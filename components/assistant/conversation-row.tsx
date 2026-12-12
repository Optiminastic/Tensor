'use client'

import { useQueryClient } from '@tanstack/react-query'
import { MessageSquare, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type JSX, useState } from 'react'

import { navItemClass } from '@/components/dashboard/nav-styles'
import { ASSISTANT_CONVERSATIONS_KEY } from '@/hooks/use-assistant-conversations'
import { cn } from '@/lib/utils'
import type { AssistantConversation } from '@/lib/validators/assistant'
import { deleteAssistantConversation } from '@/services/assistant-client.service'

import { ASSISTANT_HOME } from './assistant-paths'

export interface ConversationRowProps {
  conversation: AssistantConversation
  active: boolean
}

/**
 * One chat in the list. Delete asks once inline - a second click on the same
 * row - rather than through a browser dialog.
 */
export function ConversationRow({ conversation, active }: ConversationRowProps): JSX.Element {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function remove(): Promise<void> {
    if (!confirming) {
      setConfirming(true)
      return
    }
    setBusy(true)
    try {
      await deleteAssistantConversation(conversation.id)
      await queryClient.invalidateQueries({ queryKey: ASSISTANT_CONVERSATIONS_KEY })
      if (active) router.push(ASSISTANT_HOME)
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <div className="group relative" onMouseLeave={() => setConfirming(false)}>
      <Link
        prefetch={false}
        href={`${ASSISTANT_HOME}/${conversation.id}`}
        aria-current={active ? 'page' : undefined}
        title={conversation.title}
        className={cn(navItemClass(active), 'pr-10')}
      >
        <MessageSquare className="size-4 shrink-0" aria-hidden />
        <span className="flex-1 truncate">{conversation.title}</span>
      </Link>
      <button
        type="button"
        onClick={() => void remove()}
        disabled={busy}
        aria-label={
          confirming ? `Confirm deleting ${conversation.title}` : `Delete ${conversation.title}`
        }
        className={cn(
          'absolute top-1/2 right-2 flex h-7 -translate-y-1/2 items-center gap-1 rounded-full px-2 text-xs transition-opacity',
          confirming
            ? 'bg-danger text-white opacity-100'
            : 'text-muted-foreground hover:text-danger opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
        )}
      >
        <Trash2 className="size-3.5" aria-hidden />
        {confirming ? 'Delete' : null}
      </button>
    </div>
  )
}
