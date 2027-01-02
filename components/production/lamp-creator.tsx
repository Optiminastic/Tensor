'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import type { FramePhoto } from '@/components/production/frame-photo-uploads'
import { EMPTY_LAMP_PHOTO, LampInputs, type LampSize } from '@/components/production/lamp-inputs'
import { LampResult } from '@/components/production/lamp-result'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { buildLamp, type LampProduct, type LampRequest, type LampBuilt } from '@/lib/moon-lamp'
import { type CreatableProduct, saveBlob } from '@/lib/product-creation'

interface LampCreatorProps {
  brand: string
  /** The Night Lamp or the 3D Moon Lamp, from CREATABLE_PRODUCTS. */
  product: CreatableProduct
}

/** The request for Tensor-Core, or what the operator must fix first. */
function lampRequest(req: LampRequest, photo: FramePhoto | null): LampRequest | { error: string } {
  const hasOrder = req.orderNumber.trim() !== ''
  if (photo?.problem) return { error: photo.problem }
  if (!req.manual) return hasOrder ? req : { error: 'Enter the order number.' }
  if (!hasOrder && req.product === 'moon-lamp' && !req.size) {
    return { error: 'Choose the moon’s size: 4, 5 or 6 inch.' }
  }
  if (!hasOrder && req.product === 'night-lamp' && !req.photo) {
    return { error: 'Choose the photo for the night lamp.' }
  }
  return req
}

/**
 * The Night Lamp and the 3D Moon Lamp in Product Creation: from an order
 * number, or with the text, the photo and the moon's size entered by hand.
 */
export function LampCreator({ brand, product }: LampCreatorProps): JSX.Element {
  const kind = product.value as LampProduct
  const moon = kind === 'moon-lamp'
  const [orderNumber, setOrderNumber] = useState('')
  const [manualOn, setManualOn] = useState(false)
  const [text, setText] = useState('')
  const [size, setSize] = useState<LampSize>('')
  const [photo, setPhoto] = useState<FramePhoto>(EMPTY_LAMP_PHOTO)
  const [built, setBuilt] = useState<LampBuilt | null>(null)
  const [pending, setPending] = useState<'preview' | 'download' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => (built ? URL.revokeObjectURL(built.url) : undefined), [built])

  async function preview(): Promise<void> {
    const req = lampRequest(
      {
        product: kind,
        orderNumber,
        format: 'png',
        manual: manualOn,
        text: manualOn ? text : '',
        size: manualOn ? size : '',
        photo: manualOn ? photo.blob : null,
      },
      manualOn ? photo : null,
    )
    if ('error' in req) {
      setError(req.error)
      return
    }
    setError(null)
    setPending('preview')
    const res = await buildLamp(brand, req)
    setPending(null)
    if ('error' in res) setError(res.error)
    else
      setBuilt({
        url: URL.createObjectURL(res.blob),
        filename: res.filename,
        summary: res.summary,
        request: req,
      })
  }

  async function downloadNightLamp(): Promise<void> {
    if (!built) return
    setError(null)
    setPending('download')
    const res = await buildLamp(brand, { ...built.request, format: '3mf' })
    setPending(null)
    if ('error' in res) setError(res.error)
    else saveBlob(res.blob, res.filename)
  }

  return (
    <div className="flex flex-col gap-5">
      <Field
        label="Order number"
        htmlFor="lamp-order"
        hint={
          manualOn
            ? 'Optional: with it, anything left empty is read from the order.'
            : 'T3DPS-116420 or just 116420.'
        }
        required={!manualOn}
      >
        <Input
          id="lamp-order"
          value={orderNumber}
          onChange={e => setOrderNumber(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void preview()
            }
          }}
          placeholder="116420"
          className="font-mono"
          autoComplete="off"
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={manualOn} onChange={e => setManualOn(e.target.checked)} />
        Enter the text, photo{moon ? ' or size' : ''} manually (custom image)
      </label>
      {manualOn ? (
        <LampInputs
          moon={moon}
          text={text}
          size={size}
          photo={photo}
          onText={setText}
          onSize={setSize}
          onPhoto={setPhoto}
          hasOrder={orderNumber.trim() !== ''}
        />
      ) : null}
      {error ? (
        <p role="alert" className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}
      <Button type="button" onClick={() => void preview()} disabled={pending !== null}>
        <ImagePlus className="size-4" aria-hidden />
        {pending === 'preview' ? 'Building… (fetching the photo)' : 'Submit'}
      </Button>
      {built ? (
        <LampResult
          brand={brand}
          product={product}
          built={built}
          downloading={pending === 'download'}
          onDownloadNight={() => void downloadNightLamp()}
        />
      ) : null}
    </div>
  )
}
