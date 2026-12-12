import type { JSX } from 'react'

import { ModelFileProposalSchema } from '@/lib/validators/assistant-actions'

import { ModelFileCard } from './model-file-card'

interface ProposalCardProps {
  conversationId: string | null
  toolCallId: string
  output: unknown
}

/** A prepare_model_file step that can be built gets its Generate 3MF card. */
export function ProposalCard({
  conversationId,
  toolCallId,
  output,
}: ProposalCardProps): JSX.Element | null {
  const parsed = ModelFileProposalSchema.safeParse(output)
  if (!parsed.success || !parsed.data.can_build) return null
  return (
    <ModelFileCard conversationId={conversationId} toolCallId={toolCallId} proposal={parsed.data} />
  )
}
