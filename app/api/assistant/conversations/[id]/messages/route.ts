import { NextResponse } from 'next/server'
import { z } from 'zod'

import { resolveBackendToken } from '@/lib/backend-token'
import { env } from '@/lib/env'

export const runtime = 'nodejs'
// An answer with several lookups can take a minute or two.
export const maxDuration = 300

interface RouteContext {
  params: Promise<{ id: string }>
}

// What the chat hook posts: the whole conversation as it holds it. Only the
// newest question is sent on - Tensor-Core keeps the conversation itself, so
// the history a browser sends is never trusted as what was said.
const ChatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.string(),
        parts: z.array(z.object({ type: z.string(), text: z.string().optional() }).passthrough()),
      }),
    )
    .min(1),
})

function latestQuestion(body: unknown): string | null {
  const parsed = ChatRequestSchema.safeParse(body)
  if (!parsed.success) return null
  const last = parsed.data.messages.at(-1)
  if (last?.role !== 'user') return null
  const text = last.parts
    .filter(part => part.type === 'text')
    .map(part => part.text ?? '')
    .join('\n')
    .trim()
  return text || null
}

interface ForwardOptions {
  id: string
  question: string
  signal: AbortSignal
}

/** Sends the question to Tensor-Core, or answers why it could not. */
async function forward({ id, question, signal }: ForwardOptions): Promise<Response> {
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return NextResponse.json(
      { detail: error ?? 'Your session has expired. Sign in again.' },
      { status: 401 },
    )
  }
  try {
    return await fetch(
      `${env.TENSOR_CORE_URL}/assistant/conversations/${encodeURIComponent(id)}/messages`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
        cache: 'no-store',
        // Stop in the chat aborts this request, which cancels the answer.
        signal: AbortSignal.any([signal, AbortSignal.timeout(290_000)]),
      },
    )
  } catch {
    return NextResponse.json({ detail: 'Could not reach Tensor-Core.' }, { status: 502 })
  }
}

/** Asks one question and streams the answer back as it is written. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params
  const question = latestQuestion(await request.json().catch(() => null))
  if (!question) {
    return NextResponse.json({ detail: 'Type a question first.' }, { status: 422 })
  }
  const upstream = await forward({ id, question, signal: request.signal })
  if (!upstream.ok || !upstream.body) {
    const payload: unknown = await upstream
      .json()
      .catch(() => ({ detail: 'The assistant could not answer.' }))
    return NextResponse.json(payload, { status: upstream.status })
  }
  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'x-vercel-ai-ui-message-stream': 'v1',
      'X-Accel-Buffering': 'no',
    },
  })
}
