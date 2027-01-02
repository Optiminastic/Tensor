'use client'

import { Download, Images, LoaderCircle } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import { Button, buttonVariants } from '@/components/ui/button'
import { buildPhotoPack, type PhotoPackSummary } from '@/lib/photo-pack'
import type { PhotoPackProposal } from '@/lib/validators/assistant-actions'

interface PhotoPackCardProps {
  proposal: PhotoPackProposal
}

type Made = { url: string; filename: string; summary: PhotoPackSummary | null }

/** "2 photos on the A4 sheets, Secret Message Frame" for one order. */
function orderLine(sheetPhotos: number, prints: readonly string[]): string {
  const parts: string[] = []
  if (sheetPhotos > 0) {
    parts.push(`${sheetPhotos} photo${sheetPhotos === 1 ? '' : 's'} on the A4 sheets`)
  }
  return [...parts, ...prints].join(', ')
}

/**
 * The card under /photo: what each order will print, and a button that makes
 * the one PDF - the same prints Product Creation makes - and downloads it.
 */
export function PhotoPackCard({ proposal }: PhotoPackCardProps): JSX.Element {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [made, setMade] = useState<Made | null>(null)
  const orders = proposal.order_numbers ?? []

  useEffect(() => () => (made ? URL.revokeObjectURL(made.url) : undefined), [made])

  async function generate(): Promise<void> {
    if (!proposal.brand) return
    setError(null)
    setPending(true)
    const res = await buildPhotoPack(proposal.brand, orders)
    setPending(false)
    if ('error' in res) {
      setError(res.error)
      return
    }
    setMade({ url: URL.createObjectURL(res.blob), filename: res.filename, summary: res.summary })
  }

  const skipped = made?.summary?.skipped ?? proposal.skipped ?? []
  return (
    <div className="border-border bg-surface flex flex-col gap-3 rounded-2xl border p-4">
      <div className="flex items-start gap-3">
        <Images aria-hidden className="text-muted-foreground mt-0.5 size-5 shrink-0" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-foreground text-sm font-medium">
            Photo prints for {orders.length} order{orders.length === 1 ? '' : 's'}
          </p>
          <ul className="text-muted-foreground text-sm">
            {(proposal.orders ?? []).map(o => (
              <li key={o.order}>
                <span className="font-mono text-xs whitespace-nowrap">{o.order}</span>:{' '}
                {orderLine(o.sheet_photos, o.prints ?? [])}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {skipped.length > 0 ? (
        <p className="text-muted-foreground text-sm">Not in the PDF: {skipped.join('; ')}.</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
      {made?.summary ? (
        <p className="text-sm" aria-live="polite">
          <span className="font-mono">{made.summary.pages}</span> page
          {made.summary.pages === 1 ? '' : 's'}. Print at 100% (actual size), not “Fit to page”.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {made ? (
          <a
            href={made.url}
            download={made.filename}
            className={buttonVariants({ variant: 'primary' })}
          >
            <Download aria-hidden />
            Download {made.filename}
          </a>
        ) : (
          <Button onClick={() => void generate()} disabled={pending || !proposal.brand}>
            {pending ? <LoaderCircle aria-hidden className="animate-spin" /> : null}
            {pending ? 'Building… (fetching every photo)' : 'Generate photo PDF'}
          </Button>
        )}
      </div>
    </div>
  )
}
