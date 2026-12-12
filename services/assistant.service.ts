import type { UIMessage } from 'ai'

import { env } from '@/lib/env'
import { describeFetchFailure } from '@/lib/fetch-failure'
import { createLogger } from '@/lib/logger'
import {
  type AssistantConversation,
  type AssistantConversationDetail,
  AssistantConversationDetailSchema,
  AssistantConversationListSchema,
} from '@/lib/validators/assistant'

const log = createLogger('AssistantService')

const TIMEOUT_MS = 8_000

export class AssistantServiceError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
  }
}

async function call<T>(path: string, token: string, parse: (data: unknown) => T): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${env.TENSOR_CORE_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (error) {
    log.error({ path, err: error }, 'Tensor-Core is unreachable')
    throw new AssistantServiceError(describeFetchFailure(error, TIMEOUT_MS / 1000))
  }
  if (!response.ok) {
    const detail = await response
      .json()
      .then((body: { detail?: string }) => body.detail)
      .catch(() => undefined)
    throw new AssistantServiceError(
      detail ?? `Request failed (${response.status})`,
      response.status,
    )
  }
  return parse(await response.json())
}

/** The signed-in person's own chats, most recently used first. */
export async function listAssistantConversations(token: string): Promise<AssistantConversation[]> {
  return call(
    '/assistant/conversations',
    token,
    data => AssistantConversationListSchema.parse(data).items,
  )
}

/** One chat and its messages, ready for the chat hook. */
export async function getAssistantConversation(
  token: string,
  id: string,
): Promise<AssistantConversationDetail> {
  return call(`/assistant/conversations/${encodeURIComponent(id)}`, token, data => {
    const parsed = AssistantConversationDetailSchema.parse(data)
    return { conversation: parsed.conversation, messages: parsed.messages as UIMessage[] }
  })
}
