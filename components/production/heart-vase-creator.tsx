'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import type { FramePhoto } from '@/components/production/frame-photo-uploads'
import { EMPTY_VASE_PHOTO, HeartVaseInputs } from '@/components/production/heart-vase-inputs'
import { HeartVaseResult } from '@/components/production/heart-vase-result'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { buildHeartVase, type HeartVaseRequest, type HeartVaseSummary } from '@/lib/heart-vase'
import { saveBlob } from '@/lib/product-creation'
import { NO_ADJUST, type SecretAdjust } from '@/lib/secret-frame'

interface HeartVaseCreatorProps {
  brand: string
}

type Built = { url: string; summary: HeartVaseSummary | null }

interface RequestOptions {
  orderNumber: string
  line1: string
  line2: string
  /** Only when the manual box is ticked. */
  photo: FramePhoto | null
  adjust: SecretAdjust
}

/** The request for Tensor-Core, or what the operator must fix first. */
function buildRequest(
  format: 'png' | 'pdf',
  { orderNumber, line1, line2, photo, adjust }: RequestOptions,
): HeartVaseRequest | { error: string } {
  const hasOrder = orderNumber.trim() !== ''
  if (photo?.problem) return { error: photo.problem }
  if (!hasOrder) {
    if (!photo) return { error: 'Enter the order number.' }
    if (!line1.trim()) return { error: 'Enter line 1, the names.' }
    if (!photo.blob) return { error: 'Choose the photo.' }
  }
  return { orderNumber, format, line1, line2, photo: photo?.blob ?? null, adjust }
}

/**
 * The Initials Heart Vase's photo card in Product Creation: from an order
 * number, or with the names and the photo entered by hand.
 */
export function HeartVaseCreator({ brand }: HeartVaseCreatorProps): JSX.Element {
  const [orderNumber, setOrderNumber] = useState('')
  const [line2, setLine2] = useState('')
  const [manualOn, setManualOn] = useState(false)
  const [line1, setLine1] = useState('')
  const [photo, setPhoto] = useState<FramePhoto>(EMPTY_VASE_PHOTO)
  const [adjust, setAdjust] = useState<SecretAdjust>(NO_ADJUST)
  const [built, setBuilt] = useState<Built | null>(null)
  const [pending, setPending] = useState<'preview' | 'download' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => (built ? URL.revokeObjectURL(built.url) : undefined), [built])

  async function run(format: 'png' | 'pdf'): Promise<void> {
    const req = buildRequest(format, {
      orderNumber,
      line1: manualOn ? line1 : '',
      line2: manualOn ? line2 : '',
      photo: manualOn ? photo : null,
      adjust,
    })
    if ('error' in req) {
      setError(req.error)
      return
    }
    setError(null)
    setPending(format === 'png' ? 'preview' : 'download')
    const res = await buildHeartVase(brand, req)
    setPending(null)
    if ('error' in res) setError(res.error)
    else if (format === 'pdf') saveBlob(res.blob, res.filename)
    else setBuilt({ url: URL.createObjectURL(res.blob), summary: res.summary })
  }

  return (
    <div className="flex flex-col gap-5">
      <Field
        label="Order number"
        htmlFor="ihv-order"
        hint={
          manualOn
            ? 'Optional: with it, anything left empty is read from the order.'
            : 'T3DPS-118093 or just 118093.'
        }
        required={!manualOn}
      >
        <Input
          id="ihv-order"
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
        Enter the lines or the photo manually (custom image)
      </label>
      {manualOn ? (
        <HeartVaseInputs
          line1={line1}
          line2={line2}
          photo={photo}
          onLine1={setLine1}
          onLine2={setLine2}
          onPhoto={setPhoto}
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
        {pending === 'preview' ? 'Building… (fetching the photo)' : 'Submit'}
      </Button>
      {built ? (
        <HeartVaseResult
          previewUrl={built.url}
          summary={built.summary}
          adjust={adjust}
          onAdjust={setAdjust}
          pending={pending}
          onRefresh={() => void run('png')}
          onDownload={() => void run('pdf')}
        />
      ) : null}
    </div>
  )
}
