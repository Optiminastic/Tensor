'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import { emptyFramePhotos } from '@/components/production/frame-photo-uploads'
import {
  SecretFrameInputs,
  type SecretManualValues,
} from '@/components/production/secret-frame-inputs'
import { SecretFrameResult } from '@/components/production/secret-frame-result'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { MAX_UPLOAD_TOTAL_BYTES } from '@/lib/photo-upload'
import { saveBlob } from '@/lib/product-creation'
import {
  buildSecretFrame,
  NO_ADJUST,
  type SecretAdjust,
  type SecretFrameRequest,
  type SecretFrameSummary,
} from '@/lib/secret-frame'

interface SecretFrameCreatorProps {
  brand: string
}

type Built = { url: string; summary: SecretFrameSummary | null }

const EMPTY_MANUAL: SecretManualValues = {
  light: 'order',
  message: 0,
  photos: emptyFramePhotos(),
}

/** What is still missing before a frame with typed values can be built. */
function manualProblem(m: SecretManualValues, hasOrder: boolean): string | null {
  const photoProblem = m.photos.left.problem ?? m.photos.right.problem
  if (photoProblem) return photoProblem
  if (hasOrder) return null
  if (m.light === 'order') return 'Choose Light ON or OFF.'
  if (m.message === 0) return 'Choose the message.'
  if (!m.photos.left.blob) return 'Choose the top photo.'
  if (!m.photos.right.blob) return 'Choose the bottom photo.'
  return null
}

/**
 * The Secret Message Frame in Product Creation: from an order number alone,
 * or with Light, message and photos entered by hand. The preview shows the
 * frame lit; the PDF holds one paper for light off, two for light on.
 */
export function SecretFrameCreator({ brand }: SecretFrameCreatorProps): JSX.Element {
  const [orderNumber, setOrderNumber] = useState('')
  const [manualOn, setManualOn] = useState(false)
  const [manual, setManual] = useState<SecretManualValues>(EMPTY_MANUAL)
  const [adjust, setAdjust] = useState<{ top: SecretAdjust; bottom: SecretAdjust }>({
    top: NO_ADJUST,
    bottom: NO_ADJUST,
  })
  const [built, setBuilt] = useState<Built | null>(null)
  const [pending, setPending] = useState<'preview' | 'download' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => (built ? URL.revokeObjectURL(built.url) : undefined), [built])

  const hasOrder = orderNumber.trim() !== ''

  function request(format: 'png' | 'pdf'): SecretFrameRequest | { error: string } {
    if (!manualOn) {
      if (!hasOrder) return { error: 'Enter the order number.' }
      return { orderNumber, format, manual: null, ...adjust }
    }
    const problem = manualProblem(manual, hasOrder)
    if (problem) return { error: problem }
    const { left, right } = manual.photos
    if ((left.blob?.size ?? 0) + (right.blob?.size ?? 0) > MAX_UPLOAD_TOTAL_BYTES) {
      return { error: 'The two photos are too large together; use smaller images.' }
    }
    return {
      orderNumber,
      format,
      manual: { light: manual.light, message: manual.message, top: left.blob, bottom: right.blob },
      ...adjust,
    }
  }

  async function run(format: 'png' | 'pdf'): Promise<void> {
    const req = request(format)
    if ('error' in req) {
      setError(req.error)
      return
    }
    setError(null)
    setPending(format === 'png' ? 'preview' : 'download')
    const res = await buildSecretFrame(brand, req)
    setPending(null)
    if ('error' in res) {
      setError(res.error)
      return
    }
    if (format === 'pdf') {
      saveBlob(res.blob, res.filename)
      return
    }
    setBuilt({ url: URL.createObjectURL(res.blob), summary: res.summary })
  }

  return (
    <div className="flex flex-col gap-5">
      <Field
        label="Order number"
        htmlFor="smf-order"
        hint={
          manualOn
            ? 'Optional: with it, anything left as “As in the order” is read from the order.'
            : 'T3DPS-118093 or just 118093.'
        }
        required={!manualOn}
      >
        <Input
          id="smf-order"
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
        Enter Light, message or photos manually (custom images)
      </label>
      {manualOn ? (
        <SecretFrameInputs values={manual} onChange={setManual} hasOrder={hasOrder} />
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
        <SecretFrameResult
          previewUrl={built.url}
          summary={built.summary}
          top={adjust.top}
          bottom={adjust.bottom}
          onAdjust={(side, a) => setAdjust(prev => ({ ...prev, [side]: a }))}
          pending={pending}
          onRefresh={() => void run('png')}
          onDownload={() => void run('pdf')}
        />
      ) : null}
    </div>
  )
}
