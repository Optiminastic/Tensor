import type { Metadata } from 'next'
import type { JSX } from 'react'

import { AssistantChat } from '@/components/assistant/assistant-chat'

export const metadata: Metadata = { title: 'Assistant' }

interface AssistantPageProps {
  searchParams: Promise<{ new?: string }>
}

/**
 * A new chat. It is saved, and gets its own address, with its first question.
 * `?new=` is a fresh value per "New chat" click: a chat started here moves
 * the address on without leaving this page, so without it a second click
 * would find the previous chat still on screen.
 */
export default async function AssistantPage({
  searchParams,
}: AssistantPageProps): Promise<JSX.Element> {
  const { new: fresh } = await searchParams
  return <AssistantChat key={fresh ?? 'new'} conversationId={null} initialMessages={[]} />
}
