'use client'

import { type UseQueryResult, useQuery } from '@tanstack/react-query'

import type { AssistantConversation } from '@/lib/validators/assistant'
import { fetchAssistantConversations } from '@/services/assistant-client.service'

/** The query key every Assistant view invalidates after a chat changes. */
export const ASSISTANT_CONVERSATIONS_KEY = ['assistant-conversations'] as const

/** The signed-in person's chats, newest first. */
export function useAssistantConversations(): UseQueryResult<AssistantConversation[]> {
  return useQuery({
    queryKey: ASSISTANT_CONVERSATIONS_KEY,
    queryFn: fetchAssistantConversations,
    staleTime: 30_000,
  })
}
