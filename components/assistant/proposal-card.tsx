import type { JSX } from 'react'

import {
  ModelFileProposalSchema,
  PhotoPackProposalSchema,
} from '@/lib/validators/assistant-actions'

import { ModelFileCard } from './model-file-card'
import { PhotoPackCard } from './photo-pack-card'

interface ProposalCardProps {
  conversationId: string | null
  /** The step's tool: prepare_photo_prints gets the photo PDF card. */
  toolName?: string
  toolCallId: string
  output: unknown
}

/**
 * A prepare_model_file step that can be built gets its Generate 3MF card, a
 * prepare_photo_prints step its Generate photo PDF card.
 */
export function ProposalCard({
  conversationId,
  toolName,
  toolCallId,
  output,
}: ProposalCardProps): JSX.Element | null {
  if (toolName === 'prepare_photo_prints') {
    const pack = PhotoPackProposalSchema.safeParse(output)
    if (!pack.success || !pack.data.can_build) return null
    return <PhotoPackCard proposal={pack.data} />
  }
  const parsed = ModelFileProposalSchema.safeParse(output)
  if (!parsed.success || !parsed.data.can_build) return null
  return (
    <ModelFileCard conversationId={conversationId} toolCallId={toolCallId} proposal={parsed.data} />
  )
}
