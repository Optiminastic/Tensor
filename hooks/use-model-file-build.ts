'use client'

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { type ProductBuild, productBuildFileUrl, readProductBuild } from '@/lib/product-creation'
import type { ModelFileProposal } from '@/lib/validators/assistant-actions'
import { confirmAssistantAction } from '@/services/assistant-client.service'

interface ModelFileBuildOptions {
  conversationId: string | null
  toolCallId: string
  proposal: ModelFileProposal
}

interface ModelFileBuildState {
  build: ProductBuild | null
  fileUrl: string | null
  error: string | null
  pending: boolean
  started: boolean
  generate: () => Promise<void>
}

interface StartedBuild {
  brand: string
  id: string
}

const POLL_MS = 3_000

function finished(build: ProductBuild | undefined): boolean {
  return build?.status === 'done' || build?.status === 'failed'
}

async function fetchBuild(started: StartedBuild): Promise<ProductBuild> {
  const result = await readProductBuild(started.brand, started.id)
  if ('error' in result) throw new Error(result.error)
  return result
}

/**
 * The Generate 3MF button behind an assistant step: the click starts the
 * build, then the build is polled until its file can be downloaded. A chat
 * reopened after the click carries build_id and picks the build up again.
 */
export function useModelFileBuild({
  conversationId,
  toolCallId,
  proposal,
}: ModelFileBuildOptions): ModelFileBuildState {
  const [started, setStarted] = useState<StartedBuild | null>(
    proposal.build_id && proposal.brand ? { brand: proposal.brand, id: proposal.build_id } : null,
  )
  const [startError, setStartError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const query = useQuery({
    queryKey: ['assistant-build', started?.brand, started?.id],
    queryFn: () => fetchBuild(started as StartedBuild),
    enabled: started !== null,
    refetchInterval: q => (finished(q.state.data) ? false : POLL_MS),
  })

  async function generate(): Promise<void> {
    if (!conversationId) return
    setPending(true)
    setStartError(null)
    try {
      const result = await confirmAssistantAction(conversationId, toolCallId)
      setStarted({ brand: result.brand, id: result.build.id })
    } catch (err) {
      setStartError(err instanceof Error ? err.message : 'Could not start the build.')
    } finally {
      setPending(false)
    }
  }

  const build = query.data ?? null
  return {
    build,
    fileUrl:
      build?.status === 'done' && started ? productBuildFileUrl(started.brand, started.id) : null,
    error: startError ?? (query.error ? query.error.message : null),
    pending,
    started: started !== null,
    generate,
  }
}
