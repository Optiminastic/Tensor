'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import type { FramePhoto } from '@/components/production/frame-photo-uploads'
import { EMPTY_STAND_PHOTO, NameStandInputs } from '@/components/production/name-stand-inputs'
import { NameStandResult } from '@/components/production/name-stand-result'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  buildNameStand,
  type NameStandRequest,
  type NameStandSize,
  type NameStandSummary,
} from '@/lib/name-stand'
import { saveBlob } from '@/lib/product-creation'
import { NO_ADJUST, type SecretAdjust } from '@/lib/secret-frame'

interface NameStandCreatorProps {
  brand: string
}

type Built = { url: string; summary: NameStandSummary | null }

interface RequestOptions {
  orderNumber: string
  item: number
  name: string
  size: NameStandSize
  /** Only when the manual box is ticked. */
  photo: FramePhoto | null
  adjust: SecretAdjust
}

/** The request for Tensor-Core, or what the operator must fix first. */
function buildRequest(
  format: 'png' | 'pdf',
  { orderNumber, item, name, size, photo, adjust }: RequestOptions,
): NameStandRequest | { error: string } {
  if (photo?.problem) return { error: photo.problem }
  if (orderNumber.trim() === '') {
    if (!photo) return { error: 'Enter the order number.' }
    if (!name.trim()) return { error: 'Enter the name.' }
    if (!photo.blob) return { error: 'Choose the photo.' }
  }
  return { orderNumber, format, item, name, size, photo: photo?.blob ?? null, adjust }
}

/**
 * The Memory Name Stand's photo print in Product Creation: from an order
 * number (its name sets the print size), or with the name and photo entered
 * by hand.
 */
export function NameStandCreator({ brand }: NameStandCreatorProps): JSX.Element {
  const [orderNumber, setOrderNumber] = useState('')
  const [item, setItem] = useState(1)
  const [manualOn, setManualOn] = useState(false)
  const [name, setName] = useState('')
  const [size, setSize] = useState<NameStandSize>('')
  const [photo, setPhoto] = useState<FramePhoto>(EMPTY_STAND_PHOTO)
  const [adjust, setAdjust] = useState<SecretAdjust>(NO_ADJUST)
  const [built, setBuilt] = useState<Built | null>(null)
  const [pending, setPending] = useState<'preview' | 'download' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => (built ? URL.revokeObjectURL(built.url) : undefined), [built])

  async function run(format: 'png' | 'pdf', stand = item): Promise<void> {
    const req = buildRequest(format, {
      orderNumber,
      item: stand,
      name: manualOn ? name : '',
      size: manualOn ? size : '',
      photo: manualOn ? photo : null,
      adjust,
    })
    if ('error' in req) {
      setError(req.error)
      return
    }
    setError(null)
    setPending(format === 'png' ? 'preview' : 'download')
    const res = await buildNameStand(brand, req)
    setPending(null)
    if ('error' in res) setError(res.error)
    else if (format === 'pdf') saveBlob(res.blob, res.filename)
    else setBuilt({ url: URL.createObjectURL(res.blob), summary: res.summary })
  }

  const items = built?.summary?.items ?? 1

  return (
    <div className="flex flex-col gap-5">
      <Field
        label="Order number"
        htmlFor="mns-order"
        hint={
          manualOn
            ? 'Optional: with it, anything left empty is read from the order.'
            : 'T3DPS-118093 or just 118093.'
        }
        required={!manualOn}
      >
        <Input
          id="mns-order"
          value={orderNumber}
          onChange={e => {
            setOrderNumber(e.target.value)
            setItem(1)
          }}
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
      {items > 1 ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">This order has {items} stands:</span>
          {Array.from({ length: items }, (_, i) => i + 1).map(n => (
            <Button
              key={n}
              type="button"
              variant={n === item ? 'primary' : 'secondary'}
              aria-pressed={n === item}
              disabled={pending !== null}
              onClick={() => {
                setItem(n)
                void run('png', n)
              }}
            >
              Stand {n}
            </Button>
          ))}
        </div>
      ) : null}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={manualOn} onChange={e => setManualOn(e.target.checked)} />
        Enter the name, size or photo manually (custom image)
      </label>
      {manualOn ? (
        <NameStandInputs
          name={name}
          size={size}
          photo={photo}
          onName={setName}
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
      <Button type="button" onClick={() => void run('png')} disabled={pending !== null}>
        <ImagePlus className="size-4" aria-hidden />
        {pending === 'preview' ? 'Building… (fetching the photo)' : 'Submit'}
      </Button>
      {built ? (
        <NameStandResult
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
