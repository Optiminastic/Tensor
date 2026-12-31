'use client'

import { Download, RefreshCw } from 'lucide-react'
import type { JSX } from 'react'

import { AdjustRow } from '@/components/production/secret-frame-result'
import { Button } from '@/components/ui/button'
import type { NameStandSummary } from '@/lib/name-stand'
import type { SecretAdjust } from '@/lib/secret-frame'

interface NameStandResultProps {
  previewUrl: string
  summary: NameStandSummary | null
  adjust: SecretAdjust
  onAdjust: (adjust: SecretAdjust) => void
  pending: 'preview' | 'download' | null
  onRefresh: () => void
  onDownload: () => void
}

interface SummaryListProps {
  summary: NameStandSummary
}

const cm = (mm: number): string => String(mm / 10)

/** What Tensor-Core read, the size it chose and why, and the photo's sharpness. */
function SummaryList({ summary }: SummaryListProps): JSX.Element {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-muted-foreground">Order</dt>
      <dd className="font-mono text-sm whitespace-nowrap">
        {summary.order}
        {summary.items > 1 ? `, stand ${summary.item} of ${summary.items}` : ''}
      </dd>
      <dt className="text-muted-foreground">Name</dt>
      <dd className="font-mono">{summary.name}</dd>
      {summary.border ? (
        <>
          <dt className="text-muted-foreground">Border</dt>
          <dd>{summary.border}</dd>
        </>
      ) : null}
      <dt className="text-muted-foreground">Stand length</dt>
      <dd className="font-mono tabular-nums">{summary.length_mm} mm</dd>
      <dt className="text-muted-foreground">Photo print</dt>
      <dd>
        {summary.size}{' '}
        <span className="font-mono tabular-nums">
          {cm(summary.size_w_mm)} × {cm(summary.size_h_mm)} cm
        </span>
        {summary.size_chosen ? ', chosen by hand' : ', from the name’s length'}
      </dd>
      <dt className="text-muted-foreground">Box</dt>
      <dd>{summary.box}</dd>
      <dt className="text-muted-foreground">Photo</dt>
      <dd className={summary.photo_quality === 'blurry' ? 'text-warning' : undefined}>
        <span className="font-mono tabular-nums">{summary.photo_dpi} dpi</span>
        {summary.photo_quality === 'blurry'
          ? ', small for this size, may print soft: ask for a bigger one if you can'
          : ', sharp enough'}
      </dd>
    </dl>
  )
}

/** The print as it will come out, the photo's zoom and position, and the PDF. */
export function NameStandResult({
  previewUrl,
  summary,
  adjust,
  onAdjust,
  pending,
  onRefresh,
  onDownload,
}: NameStandResultProps): JSX.Element {
  return (
    <div className="border-border flex flex-col gap-4 rounded-2xl border p-4">
      {summary ? <SummaryList summary={summary} /> : null}
      <div className="border-border w-fit overflow-hidden rounded-xl border">
        {/* An object URL of the PNG just built; next/image cannot optimise it. */}
        <img src={previewUrl} alt="Memory Name Stand photo print preview" className="h-80 w-auto" />
      </div>
      <p className="text-muted-foreground text-sm">
        The bottom 4 cm sits behind the letters: keep faces in the upper part.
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
        Print at 100% (actual size) on A4 photo paper. Cut along the thin grey edge.
      </p>
    </div>
  )
}
