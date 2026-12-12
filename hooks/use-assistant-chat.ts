'use client'

import { useChat } from '@ai-sdk/react'
import { useQueryClient } from '@tanstack/react-query'
import { type ChatStatus, DefaultChatTransport, type UIMessage } from 'ai'
import { useState } from 'react'

import { assistantChatPath } from '@/components/assistant/assistant-paths'
import { ASSISTANT_CONVERSATIONS_KEY } from '@/hooks/use-assistant-conversations'
import {
  assistantMessagesApi,
  createAssistantConversation,
} from '@/services/assistant-client.service'

interface AssistantChatState {
  conversationId: string | null
  messages: UIMessage[]
  status: ChatStatus
  busy: boolean
  errorText: string | null
  send: (text: string) => Promise<void>
  stop: () => void
}

/** The backend's `detail` sentence when the error carries one, else its message. */
function readableError(error: Error): string {
  try {
    const body: unknown = JSON.parse(error.message)
    if (body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string') {
      return body.detail
    }
  } catch {
    // Not JSON: the message is already a sentence.
  }
  return error.message
}

// The chat being written to. A holder rather than a ref: the transport is
// made once and reads the id when it sends, after a new chat has been given one.
class ChatTarget {
  constructor(private current: string | null) {}

  get id(): string | null {
    return this.current
  }

  point(id: string): void {
    this.current = id
  }
}

function newTransport(target: ChatTarget): DefaultChatTransport<UIMessage> {
  return new DefaultChatTransport<UIMessage>({
    prepareSendMessagesRequest: ({ messages }) => ({
      api: assistantMessagesApi(target.id ?? ''),
      // Only the newest question: Tensor-Core holds the conversation.
      body: { messages: messages.slice(-1) },
    }),
  })
}

/**
 * One Assistant chat. A new chat has no id until its first question: the
 * conversation is created then, and the address changes to it without a
 * reload, so the answer keeps streaming into the same view.
 */
export function useAssistantChat(
  conversationId: string | null,
  initialMessages: UIMessage[],
): AssistantChatState {
  const queryClient = useQueryClient()
  const [target] = useState(() => new ChatTarget(conversationId))
  const [startError, setStartError] = useState<string | null>(null)
  const [transport] = useState(() => newTransport(target))
  const refreshList = (): void => {
    void queryClient.invalidateQueries({ queryKey: ASSISTANT_CONVERSATIONS_KEY })
  }
  const chat = useChat({
    id: conversationId ?? undefined,
    messages: initialMessages,
    transport,
    onFinish: refreshList,
  })

  async function send(text: string): Promise<void> {
    setStartError(null)
    if (!target.id) {
      try {
        const created = await createAssistantConversation()
        target.point(created.id)
        window.history.replaceState(null, '', assistantChatPath(created.id))
        refreshList()
      } catch (err) {
        setStartError(err instanceof Error ? err.message : 'Could not start a chat.')
        return
      }
    }
    await chat.sendMessage({ text })
  }

  return {
    conversationId: target.id,
    messages: chat.messages,
    status: chat.status,
    busy: chat.status === 'submitted' || chat.status === 'streaming',
    errorText: startError ?? (chat.error ? readableError(chat.error) : null),
    send,
    stop: () => void chat.stop(),
  }
}
