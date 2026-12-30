'use client'

import { Download, RefreshCw } from 'lucide-react'
import type { JSX } from 'react'

import { AdjustRow } from '@/components/production/secret-frame-result'
import { Button } from '@/components/ui/button'
import type { MemoryRollSummary } from '@/lib/memory-roll'
import type { SecretAdjust } from '@/lib/secret-frame'

interface MemoryRollResultProps {
  previewUrl: string
  summary: MemoryRollSummary | null
  adjusts: SecretAdjust[]
  onAdjust: (photo: number, adjust: SecretAdjust) => void
  pending: 'preview' | 'download' | null
  onRefresh: () => void
  onDownload: () => void
}

interface SummaryListProps {
  summary: MemoryRollSummary
}

/** What Tensor-Core read to make the roll, and any photo that will print badly. */
function SummaryList({ summary }: SummaryListProps): JSX.Element {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-muted-foreground">Order</dt>
      <dd className="font-mono text-sm whitespace-nowrap">{summary.order}</dd>
      <dt className="text-muted-foreground">Can</dt>
      <dd>
        {summary.colour_name}, {summary.lids} lids, {summary.tab} pull tab
      </dd>
      <dt className="text-muted-foreground">Names</dt>
      <dd>
        {summary.name_1} & {summary.name_2}
      </dd>
      <dt className="text-muted-foreground">Strip</dt>
      <dd>
        <span className="font-mono tabular-nums">{summary.photos}</span> photos,{' '}
        <span className="font-mono tabular-nums">{summary.strip_mm} mm</span>,{' '}
        {summary.pieces === 1 ? 'one piece' : `${summary.pieces} pieces glued on a 5 mm flap`}
      </dd>
      <dt className="text-muted-foreground">Photos</dt>
      <dd>
        {summary.photo_quality.every(q => q === 'sharp') ? (
          'All sharp enough to print'
        ) : (
          <ul className="flex flex-col">
            {summary.photo_quality.map((q, i) =>
              q === 'blurry' ? (
                <li key={i} className="text-warning">
                  Photo {i + 1}: too small, may print blurry
                </li>
              ) : null,
            )}
          </ul>
        )}
      </dd>
    </dl>
  )
}

/**
 * The sticker and the strip as they will print, the zoom and position of each
 * photo in its frame, and the print PDF.
 */
export function MemoryRollResult({
  previewUrl,
  summary,
  adjusts,
  onAdjust,
  pending,
  onRefresh,
  onDownload,
}: MemoryRollResultProps): JSX.Element {
  const count = summary?.photos ?? 0
  return (
    <div className="border-border flex flex-col gap-4 rounded-2xl border p-4">
      {summary ? <SummaryList summary={summary} /> : null}
      <div className="border-border overflow-x-auto rounded-xl border">
        {/* An object URL of the PNG just built; next/image cannot optimise it. */}
        <img
          src={previewUrl}
          alt="Memory Roll sticker and film strip preview"
          className="h-56 w-auto max-w-none"
        />
      </div>
      {adjusts.slice(0, count).map((a, i) => (
        <AdjustRow
          key={i}
          label={`Photo ${i + 1}`}
          value={a}
          onChange={next => onAdjust(i, next)}
        />
      ))}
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
        Print at 100% (actual size). Page 1, the film strip, on A3 130 gsm glossy paper. Page 2, the
        can sticker, on A4 sticker paper. Cut on the dashed lines.
      </p>
    </div>
  )
}
