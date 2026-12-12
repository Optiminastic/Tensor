import {
  type AssistantConversation,
  AssistantConversationListSchema,
  AssistantConversationSchema,
} from '@/lib/validators/assistant'
import { type ConfirmAction, ConfirmActionSchema } from '@/lib/validators/assistant-actions'

/** The browser side of the Tensor Assistant: calls the app's own /api routes. */

async function readDetail(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null)
  if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') {
    return body.detail
  }
  return `Request failed (${response.status})`
}

export async function fetchAssistantConversations(): Promise<AssistantConversation[]> {
  const response = await fetch('/api/assistant/conversations', { cache: 'no-store' })
  if (!response.ok) throw new Error(await readDetail(response))
  return AssistantConversationListSchema.parse(await response.json()).items
}

export async function createAssistantConversation(): Promise<AssistantConversation> {
  const response = await fetch('/api/assistant/conversations', { method: 'POST' })
  if (!response.ok) throw new Error(await readDetail(response))
  return AssistantConversationSchema.parse(await response.json())
}

export async function renameAssistantConversation(id: string, title: string): Promise<void> {
  const response = await fetch(`/api/assistant/conversations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  })
  if (!response.ok) throw new Error(await readDetail(response))
}

export async function deleteAssistantConversation(id: string): Promise<void> {
  const response = await fetch(`/api/assistant/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error(await readDetail(response))
}

/** Where a chat's questions are posted. */
export function assistantMessagesApi(id: string): string {
  return `/api/assistant/conversations/${encodeURIComponent(id)}/messages`
}

/** Presses Generate 3MF: starts the build an assistant step proposed. */
export async function confirmAssistantAction(
  conversationId: string,
  toolCallId: string,
): Promise<ConfirmAction> {
  const response = await fetch(
    `/api/assistant/conversations/${encodeURIComponent(conversationId)}/actions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool_call_id: toolCallId }),
    },
  )
  if (!response.ok) throw new Error(await readDetail(response))
  return ConfirmActionSchema.parse(await response.json())
}
