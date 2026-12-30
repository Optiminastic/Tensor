'use client'

import { Download, RefreshCw } from 'lucide-react'
import type { JSX } from 'react'

import { Button } from '@/components/ui/button'
import type { SecretAdjust, SecretFrameSummary } from '@/lib/secret-frame'

interface SecretFrameResultProps {
  previewUrl: string
  summary: SecretFrameSummary | null
  top: SecretAdjust
  bottom: SecretAdjust
  onAdjust: (side: 'top' | 'bottom', adjust: SecretAdjust) => void
  pending: 'preview' | 'download' | null
  onRefresh: () => void
  onDownload: () => void
}

/** What the one A4 page holds, in words. */
function papers(s: SecretFrameSummary): string {
  return s.sheets === 2
    ? 'photo sheet on the left (130 gsm glossy) + secret words on the right (plain white)'
    : 'photo sheet only, on the left (130 gsm glossy)'
}

/**
 * The frame as it will look, what Tensor-Core read to make it, the zoom and
 * position of each photo, and the print PDF.
 */
export function SecretFrameResult({
  previewUrl,
  summary,
  top,
  bottom,
  onAdjust,
  pending,
  onRefresh,
  onDownload,
}: SecretFrameResultProps): JSX.Element {
  return (
    <div className="border-border flex flex-col gap-4 rounded-2xl border p-4">
      {summary ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Order</dt>
          <dd className="font-mono text-sm whitespace-nowrap">{summary.order}</dd>
          <dt className="text-muted-foreground">Light</dt>
          <dd>{summary.light}</dd>
          <dt className="text-muted-foreground">Message</dt>
          <dd>
            {summary.message}. {summary.message_off}
            <span className="text-muted-foreground"> → lit: {summary.message_on}</span>
          </dd>
          <dt className="text-muted-foreground">A4 page</dt>
          <dd>{papers(summary)}</dd>
        </dl>
      ) : null}
      {/* An object URL of the PNG just built; next/image cannot optimise it. */}
      <img
        src={previewUrl}
        alt="Secret Message Frame photo sheet preview"
        className="border-border mx-auto w-full max-w-xs rounded-xl border"
      />
      <AdjustRow label="Top photo" value={top} onChange={a => onAdjust('top', a)} />
      <AdjustRow label="Bottom photo" value={bottom} onChange={a => onAdjust('bottom', a)} />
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
        {summary?.sheets === 2
          ? 'One A4 landscape page, at 100% (actual size). Print it on glossy paper and keep the left sheet, then on plain paper and keep the right sheet. Cut each on its corner marks: 144 × 206 mm.'
          : 'One A4 landscape page, at 100% (actual size), on glossy paper. Cut on the corner marks: 144 × 206 mm.'}
      </p>
    </div>
  )
}

export interface AdjustRowProps {
  label: string
  value: SecretAdjust
  onChange: (value: SecretAdjust) => void
}

/** Zoom and position for one photo; the preview redraws on Update preview. */
export function AdjustRow({ label, value, onChange }: AdjustRowProps): JSX.Element {
  const sliders = [
    { key: 'zoom', name: 'Zoom', min: 1, max: 3, step: 0.05 },
    { key: 'panX', name: 'Left – right', min: -1, max: 1, step: 0.05 },
    { key: 'panY', name: 'Up – down', min: -1, max: 1, step: 0.05 },
  ] as const
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {sliders.map(s => (
          <label key={s.key} className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">
              {s.name} <span className="font-mono tabular-nums">{value[s.key].toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step}
              value={value[s.key]}
              aria-label={`${label} ${s.name}`}
              onChange={e => onChange({ ...value, [s.key]: Number(e.target.value) })}
              className="accent-accent"
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
