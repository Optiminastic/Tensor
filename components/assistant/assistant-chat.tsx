'use client'

import type { UIMessage } from 'ai'
import { type JSX, useEffect, useRef } from 'react'

import { useAssistantChat } from '@/hooks/use-assistant-chat'

import { ChatComposer } from './chat-composer'
import { ChatEmptyState } from './chat-empty-state'
import { ChatMessage } from './chat-message'

interface AssistantChatProps {
  conversationId: string | null
  initialMessages: UIMessage[]
}

/** The chat: the conversation above, the question box pinned below it. */
export function AssistantChat({
  conversationId,
  initialMessages,
}: AssistantChatProps): JSX.Element {
  const {
    conversationId: activeId,
    messages,
    status,
    busy,
    errorText,
    send,
    stop,
  } = useAssistantChat(conversationId, initialMessages)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  return (
    <div className="flex h-dvh flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        {messages.length === 0 ? (
          <ChatEmptyState onPick={question => void send(question)} />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
            {messages.map(message => (
              <ChatMessage key={message.id} message={message} conversationId={activeId} />
            ))}
            {status === 'submitted' ? (
              <p className="text-muted-foreground text-sm">Thinking…</p>
            ) : null}
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="border-border/70 bg-background border-t px-4 py-4 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
          {errorText ? (
            <p role="alert" className="text-danger text-sm">
              {errorText}
            </p>
          ) : null}
          <ChatComposer busy={busy} onSend={text => void send(text)} onStop={stop} />
          <p className="text-muted-foreground text-xs">
            Answers come from Tensor&apos;s own data. Open the numbers it names to check them.
          </p>
        </div>
      </div>
    </div>
  )
}
