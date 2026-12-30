'use client'

import { Download, RefreshCw } from 'lucide-react'
import type { JSX } from 'react'

import { AdjustRow } from '@/components/production/secret-frame-result'
import { Button } from '@/components/ui/button'
import {
  COUPLE_PHOTO_PLACES,
  type CoupleAdjusts,
  type CoupleFrameSummary,
} from '@/lib/love-couple-frame'
import type { SecretAdjust } from '@/lib/secret-frame'

const QUALITY_WORDS: Record<CoupleFrameSummary['photo_quality'][number], string> = {
  sharp: 'sharp enough to print',
  soft: 'may print a little soft',
  blurry: 'too small, will print blurry',
  none: 'no photo',
}

interface CoupleFrameResultProps {
  previewUrl: string
  summary: CoupleFrameSummary | null
  adjusts: CoupleAdjusts
  onAdjust: (photo: number, adjust: SecretAdjust) => void
  pending: 'preview' | 'download' | null
  onRefresh: () => void
  onDownload: () => void
}

/**
 * The page as it will print, what Tensor-Core read to make it (and any photo
 * that will print badly), the zoom and position of each photo, and the PDF.
 */
export function CoupleFrameResult({
  previewUrl,
  summary,
  adjusts,
  onAdjust,
  pending,
  onRefresh,
  onDownload,
}: CoupleFrameResultProps): JSX.Element {
  return (
    <div className="border-border flex flex-col gap-4 rounded-2xl border p-4">
      {summary ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Order</dt>
          <dd className="font-mono text-sm whitespace-nowrap">{summary.order}</dd>
          <dt className="text-muted-foreground">Phrase</dt>
          <dd>
            {summary.phrase}. {summary.phrase_title}
            <span className="text-muted-foreground"> – {summary.phrase_subtitle}</span>
          </dd>
          <dt className="text-muted-foreground">Names</dt>
          <dd>
            {summary.names_line}
            {summary.names_small ? (
              <span className="text-warning"> – long names, the letters print small</span>
            ) : null}
          </dd>
          <dt className="text-muted-foreground">Photos</dt>
          <dd>
            <ul className="flex flex-col">
              {summary.photo_quality.map((q, i) => (
                <li key={i} className={q === 'sharp' ? undefined : 'text-warning'}>
                  Photo {i + 1}: {QUALITY_WORDS[q]}
                </li>
              ))}
            </ul>
          </dd>
        </dl>
      ) : null}
      {/* An object URL of the PNG just built; next/image cannot optimise it. */}
      <img
        src={previewUrl}
        alt="Love Couple Frame photo page preview"
        className="border-border mx-auto w-full max-w-xs rounded-xl border"
      />
      {adjusts.map((a, i) => (
        <AdjustRow
          key={i}
          label={COUPLE_PHOTO_PLACES[i] ?? `Photo ${i + 1}`}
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
        One A4 landscape page, at 100% (actual size), on glossy photo paper. Cut on the corner
        marks: 144 × 206 mm.
      </p>
    </div>
  )
}
