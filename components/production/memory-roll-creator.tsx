'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import {
  EMPTY_ROLL_MANUAL,
  MemoryRollInputs,
  type RollManualValues,
} from '@/components/production/memory-roll-inputs'
import { MemoryRollResult } from '@/components/production/memory-roll-result'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  buildMemoryRoll,
  MIN_ROLL_PHOTOS,
  NO_ROLL_ADJUSTS,
  type MemoryRollRequest,
  type MemoryRollSummary,
} from '@/lib/memory-roll'
import { MAX_UPLOAD_TOTAL_BYTES } from '@/lib/photo-upload'
import { saveBlob } from '@/lib/product-creation'
import type { SecretAdjust } from '@/lib/secret-frame'

interface MemoryRollCreatorProps {
  brand: string
}

type Built = { url: string; summary: MemoryRollSummary | null }

/** What is still missing before a roll with typed values can be built. */
function manualProblem(m: RollManualValues, hasOrder: boolean): string | null {
  const bad = m.photos.find(p => p.problem)
  if (bad?.problem) return bad.problem
  if (hasOrder) return null
  if (!m.colour) return 'Choose the can colour.'
  if (!m.name1.trim() || !m.name2.trim()) return 'Enter both names.'
  const count = m.count || MIN_ROLL_PHOTOS
  const missing = m.photos.slice(0, count).findIndex(p => !p.blob)
  if (missing >= 0) return `Choose photo ${missing + 1}.`
  return null
}

interface RequestOptions {
  orderNumber: string
  manual: RollManualValues | null
  adjusts: SecretAdjust[]
}

/** The request for Tensor-Core, or what the operator must fix first. */
function buildRequest(
  format: 'png' | 'pdf',
  { orderNumber, manual, adjusts }: RequestOptions,
): MemoryRollRequest | { error: string } {
  const hasOrder = orderNumber.trim() !== ''
  if (!manual) {
    if (!hasOrder) return { error: 'Enter the order number.' }
    return { orderNumber, format, manual: null, adjusts }
  }
  const problem = manualProblem(manual, hasOrder)
  if (problem) return { error: problem }
  const count = manual.count || (hasOrder ? 0 : MIN_ROLL_PHOTOS)
  const photos = manual.photos.map(p => p.blob)
  if (photos.reduce((sum, p) => sum + (p?.size ?? 0), 0) > MAX_UPLOAD_TOTAL_BYTES) {
    return { error: 'The photos are too large together; use smaller images.' }
  }
  const { colour, name1, name2, end, captions } = manual
  return {
    orderNumber,
    format,
    manual: { colour, name1, name2, count, end, captions, photos },
    adjusts,
  }
}

/**
 * The Memory Roll in Product Creation: from an order number alone, or with the
 * colour, names and photos entered by hand.
 */
export function MemoryRollCreator({ brand }: MemoryRollCreatorProps): JSX.Element {
  const [orderNumber, setOrderNumber] = useState('')
  const [manualOn, setManualOn] = useState(false)
  const [manual, setManual] = useState<RollManualValues>(EMPTY_ROLL_MANUAL)
  const [adjusts, setAdjusts] = useState<SecretAdjust[]>(NO_ROLL_ADJUSTS)
  const [built, setBuilt] = useState<Built | null>(null)
  const [pending, setPending] = useState<'preview' | 'download' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => (built ? URL.revokeObjectURL(built.url) : undefined), [built])

  async function run(format: 'png' | 'pdf'): Promise<void> {
    const req = buildRequest(format, { orderNumber, manual: manualOn ? manual : null, adjusts })
    if ('error' in req) {
      setError(req.error)
      return
    }
    setError(null)
    setPending(format === 'png' ? 'preview' : 'download')
    const res = await buildMemoryRoll(brand, req)
    setPending(null)
    if ('error' in res) setError(res.error)
    else if (format === 'pdf') saveBlob(res.blob, res.filename)
    else setBuilt({ url: URL.createObjectURL(res.blob), summary: res.summary })
  }

  return (
    <div className="flex flex-col gap-5">
      <Field
        label="Order number"
        htmlFor="mr-order"
        hint={
          manualOn
            ? 'Optional: with it, anything left empty is read from the order.'
            : 'T3DPS-118093 or just 118093.'
        }
        required={!manualOn}
      >
        <Input
          id="mr-order"
          value={orderNumber}
          onChange={e => setOrderNumber(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void run('png')
            }
          }}
          placeholder="118093"
          className="font-mono"
          autoComplete="off"
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={manualOn} onChange={e => setManualOn(e.target.checked)} />
        Enter the colour, names or photos manually (custom images)
      </label>
      {manualOn ? (
        <MemoryRollInputs
          values={manual}
          onChange={setManual}
          hasOrder={orderNumber.trim() !== ''}
        />
      ) : null}
      {error ? (
        <p role="alert" className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}
      <Button type="button" onClick={() => void run('png')} disabled={pending !== null}>
        <ImagePlus className="size-4" aria-hidden />
        {pending === 'preview' ? 'Building… (fetching the photos)' : 'Submit'}
      </Button>
      {built ? (
        <MemoryRollResult
          previewUrl={built.url}
          summary={built.summary}
          adjusts={adjusts}
          onAdjust={(i, a) => setAdjusts(prev => prev.map((p, j) => (j === i ? a : p)))}
          pending={pending}
          onRefresh={() => void run('png')}
          onDownload={() => void run('pdf')}
        />
      ) : null}
    </div>
  )
}
