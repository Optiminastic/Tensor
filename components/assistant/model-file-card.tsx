'use client'

import { Download, FileBox, LoaderCircle } from 'lucide-react'
import type { JSX } from 'react'

import { Button, buttonVariants } from '@/components/ui/button'
import { useModelFileBuild } from '@/hooks/use-model-file-build'
import type { ProductBuild } from '@/lib/product-creation'
import type { ModelFileProposal } from '@/lib/validators/assistant-actions'

import { CustomValues } from './custom-values'

interface ModelFileCardProps {
  conversationId: string | null
  toolCallId: string
  proposal: ModelFileProposal
}

const PROGRESS: Record<ProductBuild['status'], string> = {
  queued: 'Waiting for the production worker…',
  building: 'Building the model…',
  done: 'Ready.',
  failed: 'The build failed.',
}

/** "3MF for order X", "Custom 3MF for order X" or, typed from nothing, "Custom 3MF". */
function CardTitle({ proposal }: { proposal: ModelFileProposal }): JSX.Element {
  const prefix = proposal.custom ? 'Custom 3MF' : '3MF'
  if (proposal.order_number === 'MANUAL') return <>{prefix} from typed values</>
  return (
    <>
      {prefix} for order{' '}
      <span className="font-mono whitespace-nowrap">{proposal.order_number}</span>
    </>
  )
}

/**
 * The only thing the assistant can set going: a 3MF, from an order or from custom values. Nothing is
 * built until the person presses Generate 3MF here.
 */
export function ModelFileCard({
  conversationId,
  toolCallId,
  proposal,
}: ModelFileCardProps): JSX.Element {
  const { build, fileUrl, error, pending, started, generate } = useModelFileBuild({
    conversationId,
    toolCallId,
    proposal,
  })
  const working = started && (!build || build.status === 'queued' || build.status === 'building')

  return (
    <div className="border-border bg-surface flex flex-col gap-3 rounded-2xl border p-4">
      <div className="flex items-start gap-3">
        <FileBox aria-hidden className="text-muted-foreground mt-0.5 size-5 shrink-0" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-foreground text-sm font-medium">
            <CardTitle proposal={proposal} />
          </p>
          <ul className="text-muted-foreground text-sm">
            {(proposal.items ?? []).map(item => (
              <li key={`${item.name}-${item.sku}`}>
                {item.name} <span className="font-mono text-xs">{item.sku}</span>
              </li>
            ))}
          </ul>
          {proposal.values ? (
            <CustomValues values={proposal.values} changed={proposal.changed ?? []} />
          ) : null}
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
      {build?.status === 'failed' && build.error ? (
        <p className="text-danger text-sm">{build.error}</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {!started ? (
          <Button onClick={() => void generate()} disabled={pending || !conversationId}>
            {pending ? <LoaderCircle aria-hidden className="animate-spin" /> : null}
            {pending ? 'Starting…' : 'Generate 3MF'}
          </Button>
        ) : null}
        {fileUrl ? (
          <a href={fileUrl} className={buttonVariants({ variant: 'primary' })}>
            <Download aria-hidden />
            Download {build?.filename ?? '3MF'}
          </a>
        ) : null}
        {started && build && build.status !== 'done' ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm" aria-live="polite">
            {working ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : null}
            {PROGRESS[build.status]}
          </p>
        ) : null}
      </div>
    </div>
  )
}
