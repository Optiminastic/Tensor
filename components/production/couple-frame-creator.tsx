'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import {
  CoupleFrameInputs,
  couplePhotos,
  EMPTY_COUPLE_MANUAL,
  type CoupleManualValues,
} from '@/components/production/couple-frame-inputs'
import { CoupleFrameResult } from '@/components/production/couple-frame-result'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  buildCoupleFrame,
  NO_COUPLE_ADJUSTS,
  type CoupleAdjusts,
  type CoupleFrameRequest,
  type CoupleFrameSummary,
} from '@/lib/love-couple-frame'
import { MAX_UPLOAD_TOTAL_BYTES } from '@/lib/photo-upload'
import { saveBlob } from '@/lib/product-creation'

interface CoupleFrameCreatorProps {
  brand: string
}

type Built = { url: string; summary: CoupleFrameSummary | null }

/** What is still missing before a frame with typed values can be built. */
function manualProblem(m: CoupleManualValues, hasOrder: boolean): string | null {
  for (const pair of m.pairs) {
    const problem = pair.left.problem ?? pair.right.problem
    if (problem) return problem
  }
  if (hasOrder) return null
  if (m.phrase === 0) return 'Choose the phrase.'
  if (!m.name1.trim() || !m.name2.trim()) return 'Enter both names.'
  const missing = couplePhotos(m).findIndex(p => !p)
  if (missing >= 0) return `Choose photo ${missing + 1}.`
  return null
}

interface RequestOptions {
  orderNumber: string
  manual: CoupleManualValues | null
  adjusts: CoupleAdjusts
}

/** The request for Tensor-Core, or what the operator must fix first. */
function buildRequest(
  format: 'png' | 'pdf',
  { orderNumber, manual, adjusts }: RequestOptions,
): CoupleFrameRequest | { error: string } {
  const hasOrder = orderNumber.trim() !== ''
  if (!manual) {
    if (!hasOrder) return { error: 'Enter the order number.' }
    return { orderNumber, format, manual: null, adjusts }
  }
  const problem = manualProblem(manual, hasOrder)
  if (problem) return { error: problem }
  const photos = couplePhotos(manual)
  if (photos.reduce((sum, p) => sum + (p?.size ?? 0), 0) > MAX_UPLOAD_TOTAL_BYTES) {
    return { error: 'The four photos are too large together; use smaller images.' }
  }
  const { phrase, name1, name2 } = manual
  return { orderNumber, format, manual: { phrase, name1, name2, photos }, adjusts }
}

/**
 * The Love Couple Frame in Product Creation: from an order number alone, or
 * with the phrase, names and photos entered by hand.
 */
export function CoupleFrameCreator({ brand }: CoupleFrameCreatorProps): JSX.Element {
  const [orderNumber, setOrderNumber] = useState('')
  const [manualOn, setManualOn] = useState(false)
  const [manual, setManual] = useState<CoupleManualValues>(EMPTY_COUPLE_MANUAL)
  const [adjusts, setAdjusts] = useState<CoupleAdjusts>(NO_COUPLE_ADJUSTS)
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
    const res = await buildCoupleFrame(brand, req)
    setPending(null)
    if ('error' in res) setError(res.error)
    else if (format === 'pdf') saveBlob(res.blob, res.filename)
    else setBuilt({ url: URL.createObjectURL(res.blob), summary: res.summary })
  }

  return (
    <div className="flex flex-col gap-5">
      <Field
        label="Order number"
        htmlFor="lcf-order"
        hint={
          manualOn
            ? 'Optional: with it, anything left empty is read from the order.'
            : 'T3DPS-118093 or just 118093.'
        }
        required={!manualOn}
      >
        <Input
          id="lcf-order"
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
        Enter the phrase, names or photos manually (custom images)
      </label>
      {manualOn ? (
        <CoupleFrameInputs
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
        <CoupleFrameResult
          previewUrl={built.url}
          summary={built.summary}
          adjusts={adjusts}
          onAdjust={(i, a) =>
            setAdjusts(prev => prev.map((p, j) => (j === i ? a : p)) as CoupleAdjusts)
          }
          pending={pending}
          onRefresh={() => void run('png')}
          onDownload={() => void run('pdf')}
        />
      ) : null}
    </div>
  )
}
