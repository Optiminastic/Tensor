import type { UIMessage } from 'ai'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { JSX } from 'react'

import { AssistantChat } from '@/components/assistant/assistant-chat'
import { resolveBackendToken } from '@/lib/backend-token'
import { AssistantServiceError, getAssistantConversation } from '@/services/assistant.service'

export const metadata: Metadata = { title: 'Assistant' }

export const dynamic = 'force-dynamic'

interface AssistantConversationPageProps {
  params: Promise<{ id: string }>
}

/** One saved chat, reopened where it left off. */
export default async function AssistantConversationPage({
  params,
}: AssistantConversationPageProps): Promise<JSX.Element> {
  const { id } = await params
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return <p className="text-danger p-8 text-sm">{error ?? 'Sign in again to see this chat.'}</p>
  }
  let messages: UIMessage[]
  try {
    messages = (await getAssistantConversation(token, id)).messages
  } catch (err) {
    if (err instanceof AssistantServiceError && err.status === 404) notFound()
    const message = err instanceof Error ? err.message : 'Could not open this chat.'
    return <p className="text-danger p-8 text-sm">{message}</p>
  }
  return <AssistantChat key={id} conversationId={id} initialMessages={messages} />
}
