'use client'

import { Download, RefreshCw } from 'lucide-react'
import type { JSX } from 'react'

import { AdjustRow } from '@/components/production/secret-frame-result'
import { Button } from '@/components/ui/button'
import type { HeartVaseSummary } from '@/lib/heart-vase'
import type { SecretAdjust } from '@/lib/secret-frame'

interface HeartVaseResultProps {
  previewUrl: string
  summary: HeartVaseSummary | null
  adjust: SecretAdjust
  onAdjust: (adjust: SecretAdjust) => void
  pending: 'preview' | 'download' | null
  onRefresh: () => void
  onDownload: () => void
}

interface SummaryListProps {
  summary: HeartVaseSummary
}

/** What Tensor-Core read to make the card, and whether the photo is sharp. */
function SummaryList({ summary }: SummaryListProps): JSX.Element {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-muted-foreground">Order</dt>
      <dd className="font-mono text-sm whitespace-nowrap">{summary.order}</dd>
      {summary.initials ? (
        <>
          <dt className="text-muted-foreground">Initials</dt>
          <dd className="font-mono">{summary.initials}</dd>
        </>
      ) : null}
      <dt className="text-muted-foreground">Line 1</dt>
      <dd>{summary.line_1}</dd>
      <dt className="text-muted-foreground">Line 2</dt>
      <dd>{summary.line_2 || 'None'}</dd>
      <dt className="text-muted-foreground">Photo</dt>
      <dd className={summary.photo_quality === 'blurry' ? 'text-warning' : undefined}>
        <span className="font-mono tabular-nums">{summary.photo_dpi} dpi</span>
        {summary.photo_quality === 'blurry' ? ', too small, may print soft' : ', sharp enough'}
      </dd>
    </dl>
  )
}

/** The card as it will print, the photo's zoom and position, and the PDF. */
export function HeartVaseResult({
  previewUrl,
  summary,
  adjust,
  onAdjust,
  pending,
  onRefresh,
  onDownload,
}: HeartVaseResultProps): JSX.Element {
  return (
    <div className="border-border flex flex-col gap-4 rounded-2xl border p-4">
      {summary ? <SummaryList summary={summary} /> : null}
      <div className="border-border w-fit overflow-hidden rounded-xl border">
        {/* An object URL of the PNG just built; next/image cannot optimise it. */}
        <img src={previewUrl} alt="Heart Vase photo card preview" className="h-80 w-auto" />
      </div>
      <p className="text-muted-foreground text-sm">
        The right 20 mm of the card slides into the first letter: keep faces out of it.
      </p>
      <AdjustRow label="Photo" value={adjust} onChange={onAdjust} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={onRefresh} disabled={pending !== null}>
          <RefreshCw className="size-4" aria-hidden />
          {pending === 'preview' ? 'Updating…' : 'Update preview'}
        </Button>
        <Button type="button" onClick={onDownload} disabled={pending !== null}>
          <Download className="size-4" aria-hidden />
          {pending === 'download' ? 'Building PDF…' : 'Download print PDF'}
        </Button>
      </div>
      <p className="text-muted-foreground text-sm">
        Print at 100% (actual size) on A4 250 gsm paper. Cut on the dotted border to 120 × 160 mm.
      </p>
    </div>
  )
}
