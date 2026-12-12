'use client'

import { Plus } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import type { JSX } from 'react'

import { navItemClass } from '@/components/dashboard/nav-styles'
import { useAssistantConversations } from '@/hooks/use-assistant-conversations'
import { cn } from '@/lib/utils'

import { ASSISTANT_HOME } from './assistant-paths'
import { ConversationRow } from './conversation-row'

interface ConversationListProps {
  filter: string
}

/**
 * The Assistant's chats, in the sidebar panel where other areas list their
 * pages.
 */
export function ConversationList({ filter }: ConversationListProps): JSX.Element {
  const pathname = usePathname()
  const router = useRouter()
  const { data, isPending, error } = useAssistantConversations()
  const needle = filter.trim().toLowerCase()
  const shown = (data ?? []).filter(c => !needle || c.title.toLowerCase().includes(needle))

  return (
    <div className="flex flex-col gap-0.5">
      <button
        type="button"
        onClick={() => router.push(`${ASSISTANT_HOME}?new=${Date.now()}`)}
        className={cn(navItemClass(false), 'text-foreground mb-2 w-full font-medium')}
      >
        <Plus className="size-4 shrink-0" aria-hidden />
        New chat
      </button>
      {isPending ? <p className="text-muted-foreground px-4 text-sm">Loading chats…</p> : null}
      {error ? <p className="text-danger px-4 text-sm">{error.message}</p> : null}
      {data && data.length === 0 ? (
        <p className="text-muted-foreground px-4 text-sm text-pretty">
          Your chats appear here. Ask about an order, a job, a batch or this week&apos;s calls.
        </p>
      ) : null}
      {shown.map(conversation => (
        <ConversationRow
          key={conversation.id}
          conversation={conversation}
          active={pathname === `${ASSISTANT_HOME}/${conversation.id}`}
        />
      ))}
      {data && data.length > 0 && shown.length === 0 ? (
        <p className="text-muted-foreground px-4 text-sm">No chat matches.</p>
      ) : null}
    </div>
  )
}
