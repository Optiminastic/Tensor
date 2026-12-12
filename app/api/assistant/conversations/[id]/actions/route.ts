import { NextResponse } from 'next/server'
import { z } from 'zod'

import { proxyAssistant } from '@/lib/assistant-proxy'

export const runtime = 'nodejs'

interface RouteContext {
  params: Promise<{ id: string }>
}

const ConfirmSchema = z.object({ tool_call_id: z.string().trim().min(1).max(200) })

/** Confirms a step the assistant proposed: today, building an order's 3MF. */
export async function POST(request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params
  const parsed = ConfirmSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ detail: 'Say which step to confirm.' }, { status: 422 })
  }
  return proxyAssistant({
    path: `/assistant/conversations/${encodeURIComponent(id)}/actions`,
    method: 'POST',
    body: parsed.data,
    timeoutMs: 20_000,
  })
}
