import { NextResponse } from 'next/server'
import { z } from 'zod'

import { proxyAssistant } from '@/lib/assistant-proxy'

export const runtime = 'nodejs'

interface RouteContext {
  params: Promise<{ id: string }>
}

const RenameSchema = z.object({ title: z.string().trim().min(1).max(200) })

function pathFor(id: string): string {
  return `/assistant/conversations/${encodeURIComponent(id)}`
}

/** Renames a chat. */
export async function PATCH(request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params
  const parsed = RenameSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ detail: 'Give the chat a name.' }, { status: 422 })
  }
  return proxyAssistant({ path: pathFor(id), method: 'PATCH', body: parsed.data })
}

/** Deletes a chat. */
export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  const { id } = await context.params
  return proxyAssistant({ path: pathFor(id), method: 'DELETE' })
}
