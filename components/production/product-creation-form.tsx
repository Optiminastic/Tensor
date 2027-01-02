'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type FormEvent, type JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import { BuildFirstResult } from '@/components/production/build-first-result'
import { CoupleFrameCreator } from '@/components/production/couple-frame-creator'
import {
  type CustomPhoto,
  CustomPhotoUploads,
  emptyCustomPhoto,
} from '@/components/production/custom-photo-uploads'
import {
  emptyFramePhotos,
  FramePhotoUploads,
  type FramePhotos,
} from '@/components/production/frame-photo-uploads'
import { HeartVaseCreator } from '@/components/production/heart-vase-creator'
import { LampCreator } from '@/components/production/lamp-creator'
import { ManualSection } from '@/components/production/manual-section'
import { MemoryRollCreator } from '@/components/production/memory-roll-creator'
import { NameStandCreator } from '@/components/production/name-stand-creator'
import { PhotoSheetEditor } from '@/components/production/photo-sheet-editor'
import { ProductCreationResult } from '@/components/production/product-creation-result'
import { SecretFrameCreator } from '@/components/production/secret-frame-creator'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useManualProducts } from '@/hooks/use-manual-products'
import { useOrderProducts } from '@/hooks/use-order-products'
import { MAX_UPLOAD_TOTAL_BYTES } from '@/lib/photo-upload'
import {
  buildProductFile,
  CREATABLE_PRODUCTS,
  type FrameSides,
  MANUAL_PRODUCT,
  saveBlob,
  type SheetAdjust,
  type SheetUpload,
} from '@/lib/product-creation'
import { optionBuildRequest } from '@/lib/registry-order-products'
import type { ManualField } from '@/lib/validators/manual-build'
import type { PhotoSheetSummary } from '@/lib/validators/photo-sheet'

const TRIGGER = 'bg-surface border-border h-10 rounded-xl px-3 text-sm shadow-xs'

interface ProductCreationFormProps {
  brand: string
}

type Built = {
  product: string
  order: string
  url: string
  filename: string
  summary: PhotoSheetSummary | null
  /** Photos uploaded for the sheet, sent again with the download. */
  uploads: SheetUpload[]
  /** The operator's photo edits, sent with every redraw and download. */
  adjust: SheetAdjust
  /** DNP photo frame photos chosen by hand, sent again with the download. */
  sides?: FrameSides
}
/** run remounts the result, so Submit again starts (or finds) the build again. */
type BuildFirst = { product: string; order: string; run: number }
/** A build from typed values: what it is of, and the request that makes it. */
type ManualBuild = { subject: string; request: string; run: number }

/**
 * Choose a product, give an order number, get the print file.
 *
 * The PNG preview is built first and shown, because looking at it is the
 * check: a photo cropped through somebody's face is visible here and nowhere
 * else before it is printed. The print file - PDF or 3MF - is built on request
 * from the same order.
 */
export function ProductCreationForm({ brand }: ProductCreationFormProps): JSX.Element {
  const [product, setProduct] = useState<string>(CREATABLE_PRODUCTS[0]?.value ?? '')
  const [orderNumber, setOrderNumber] = useState('')
  const [pending, setPending] = useState<'preview' | 'download' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [built, setBuilt] = useState<Built | null>(null)
  const [buildFirst, setBuildFirst] = useState<BuildFirst | null>(null)
  const manual = useManualProducts(brand)
  const [manualBuild, setManualBuild] = useState<ManualBuild | null>(null)
  const [fields, setFields] = useState<ManualField[]>([])
  const [values, setValues] = useState<Record<string, string>>({})
  const [customOn, setCustomOn] = useState(false)
  const [editing, setEditing] = useState(false)
  const [customRows, setCustomRows] = useState<CustomPhoto[]>(() => [emptyCustomPhoto()])
  const [frameOn, setFrameOn] = useState(false)
  const [framePhotos, setFramePhotos] = useState<FramePhotos>(emptyFramePhotos)

  // The preview is a blob URL; release it when it is replaced or the page goes.
  useEffect(() => () => (built ? URL.revokeObjectURL(built.url) : undefined), [built])

  const options = useOrderProducts(brand)
  const chosen = (options.find(o => o.key === product) ?? options[0])?.product
  const builtProduct = CREATABLE_PRODUCTS.find(p => p.value === built?.product)
  const buildFirstOption = options.find(o => o.key === buildFirst?.product)
  const customActive = !manual.enabled && Boolean(chosen?.multiOrder) && customOn
  const isFrame = !manual.enabled && chosen?.value === 'dnp-photo-frame'
  // Its own inputs and buttons: Light, message and two photos, not just an order.
  const isSecret = !manual.enabled && chosen?.value === 'secret-message-frame'
  // The same for the Love Couple Frame: phrase, two names and four photos.
  const isCouple = !manual.enabled && chosen?.value === 'love-couple-frame'
  const isRoll = !manual.enabled && chosen?.value === 'memory-roll'
  const isVase = !manual.enabled && chosen?.value === 'heart-vase'
  const isStand = !manual.enabled && chosen?.value === 'name-stand'
  // The lamps: photo and text from the order, or entered by hand.
  const lamp =
    !manual.enabled && (chosen?.value === 'night-lamp' || chosen?.value === 'moon-lamp')
      ? chosen.value
      : null
  const frameActive = isFrame && frameOn
  const hasOrders = frameActive
    ? Boolean(framePhotos.left.blob && framePhotos.right.blob)
    : orderNumber.trim() !== '' || (customActive && customRows.some(r => r.orders.trim() !== ''))

  function submitManual(): void {
    const missing = fields.find(f => f.required && !manualValue(f, values).trim())
    if (missing) {
      setError(`Fill in ${missing.key}.`)
      return
    }
    if (!manual.variant) return
    const filled = Object.fromEntries(
      fields.map(f => [f.key, manualValue(f, values).trim()]).filter(([, v]) => v !== ''),
    )
    setBuilt(null)
    setBuildFirst(null)
    setManualBuild({
      subject: `${manual.product?.name ?? ''} (${manual.variant.sku})`,
      request: JSON.stringify({ sku: manual.variant.sku, values: filled }),
      run: (manualBuild?.run ?? 0) + 1,
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (isSecret || isCouple || isRoll || isVase || isStand || lamp) return
    setError(null)
    if (manual.enabled) {
      submitManual()
      return
    }
    setManualBuild(null)
    const order = orderNumber.trim()
    if (chosen?.buildFirst) {
      // The picture comes from the finished model, so the build is the preview.
      setBuilt(null)
      setBuildFirst({ product, order, run: (buildFirst?.run ?? 0) + 1 })
      return
    }
    setBuildFirst(null)
    const uploads = customActive ? sheetUploads(customRows) : []
    if (!Array.isArray(uploads)) {
      setError(uploads.error)
      return
    }
    const sides = frameActive ? frameSides(framePhotos) : undefined
    if (sides && 'error' in sides) {
      setError(sides.error)
      return
    }
    setPending('preview')
    const res = await buildProductFile(brand, product, {
      order_number: order,
      format: 'png',
      uploads,
      sides,
    })
    setPending(null)
    if ('error' in res) {
      setError(res.error)
      return
    }
    setBuilt({
      product,
      order,
      url: URL.createObjectURL(res.blob),
      filename: res.filename,
      summary: res.summary,
      uploads,
      adjust: {},
      sides,
    })
  }

  async function download(): Promise<void> {
    if (!built || !builtProduct) return
    setError(null)
    setPending('download')
    const res = await buildProductFile(brand, built.product, {
      order_number: built.order,
      format: builtProduct.download.format,
      uploads: built.uploads,
      adjust: built.adjust,
      sides: built.sides,
    })
    setPending(null)
    if ('error' in res) {
      setError(res.error)
      return
    }
    saveBlob(res.blob, res.filename)
  }

  async function applyEdits(adjust: SheetAdjust): Promise<void> {
    if (!built) return
    setError(null)
    setPending('preview')
    const res = await buildProductFile(brand, built.product, {
      order_number: built.order,
      format: 'png',
      uploads: built.uploads,
      adjust,
    })
    setPending(null)
    if ('error' in res) {
      setError(res.error)
      return
    }
    URL.revokeObjectURL(built.url)
    setBuilt({ ...built, url: URL.createObjectURL(res.blob), summary: res.summary, adjust })
    setEditing(false)
  }

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <Card className="w-full max-w-lg p-6">
        <form onSubmit={submit} className="flex flex-col gap-5">
          <Field
            label="Product"
            hint={
              manual.enabled
                ? 'Registry products with a variable mapping; the inputs below come from it.'
                : chosen?.hint
            }
          >
            {/* The dashboard's own dropdown (as on the filter bars), not the
                browser's: the native list opened in the OS style, unlike
                every other picker in the product. */}
            {manual.enabled ? (
              <Select
                aria-label="Product"
                placeholder={manual.products ? 'Choose a product' : 'Loading the registry…'}
                selectedKey={manual.code}
                onSelectionChange={key => {
                  if (key === null) return
                  manual.chooseProduct(String(key))
                  setValues({})
                }}
                className="w-full"
                triggerClassName={TRIGGER}
                popoverClassName="w-(--trigger-width)"
              >
                {(manual.products ?? []).map(p => (
                  <SelectItem key={p.code} id={p.code}>
                    {p.name}
                  </SelectItem>
                ))}
              </Select>
            ) : (
              <Select
                aria-label="Product"
                selectedKey={product}
                onSelectionChange={key => key !== null && setProduct(String(key))}
                className="w-full"
                triggerClassName={TRIGGER}
                popoverClassName="w-(--trigger-width)"
              >
                {options.map(o => (
                  <SelectItem key={o.key} id={o.key}>
                    {o.product.label}
                  </SelectItem>
                ))}
              </Select>
            )}
          </Field>
          {isSecret ? (
            <SecretFrameCreator brand={brand} />
          ) : isCouple ? (
            <CoupleFrameCreator brand={brand} />
          ) : isRoll ? (
            <MemoryRollCreator brand={brand} />
          ) : isVase ? (
            <HeartVaseCreator brand={brand} />
          ) : isStand ? (
            <NameStandCreator brand={brand} />
          ) : lamp && chosen ? (
            <LampCreator key={lamp} brand={brand} product={chosen} />
          ) : (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={manual.enabled}
                  onChange={e => {
                    manual.setEnabled(e.target.checked)
                    setError(null)
                  }}
                />
                Add variable values manually
              </label>
              {manual.enabled ? (
                <ManualSection
                  brand={brand}
                  manual={manual}
                  values={values}
                  onValues={setValues}
                  onFields={setFields}
                />
              ) : (
                <Field
                  label={chosen?.multiOrder ? 'Order numbers' : 'Order number'}
                  htmlFor="pc-order"
                  hint={
                    chosen?.multiOrder
                      ? 'Separate them with commas: 116324,115443,117584.'
                      : frameActive
                        ? 'Optional with custom images: it only names the file.'
                        : 'T3DPS-116597 or just 116597.'
                  }
                  required={!frameActive}
                >
                  <Input
                    id="pc-order"
                    value={orderNumber}
                    onChange={e => setOrderNumber(e.target.value)}
                    placeholder={chosen?.multiOrder ? '116324,115443,117584' : '116597'}
                    className="font-mono"
                    autoComplete="off"
                  />
                </Field>
              )}
              {isFrame ? (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={frameOn}
                    onChange={e => setFrameOn(e.target.checked)}
                  />
                  Use custom images
                </label>
              ) : null}
              {frameActive ? (
                <div className="flex flex-col gap-2">
                  <p className="text-muted-foreground text-sm">
                    These two photos are used instead of the order’s LEFT PHOTO and RIGHT PHOTO,
                    each cut into 9 strips on the A4 page.
                  </p>
                  <FramePhotoUploads photos={framePhotos} onChange={setFramePhotos} />
                </div>
              ) : null}
              {!manual.enabled && chosen?.multiOrder ? (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={customOn}
                    onChange={e => setCustomOn(e.target.checked)}
                  />
                  Add custom image
                </label>
              ) : null}
              {customActive ? (
                <div className="flex flex-col gap-2">
                  <p className="text-muted-foreground text-sm">
                    For each order named here, these images replace the customer’s photos, at the
                    size its product takes. An order named only here is added to the run.
                  </p>
                  <CustomPhotoUploads rows={customRows} onChange={setCustomRows} />
                </div>
              ) : null}
              {error ? (
                <p
                  role="alert"
                  className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm"
                >
                  {error}
                </p>
              ) : null}
              <Button
                type="submit"
                disabled={
                  pending !== null ||
                  (manual.enabled ? !manual.variant || fields.length === 0 : !hasOrders)
                }
              >
                <ImagePlus className="size-4" aria-hidden />
                {pending === 'preview'
                  ? chosen?.multiOrder
                    ? 'Building… (fetching every photo)'
                    : 'Building… (fetching the photo)'
                  : 'Submit'}
              </Button>
            </>
          )}
        </form>
      </Card>

      {built && builtProduct ? (
        <ProductCreationResult
          brand={brand}
          product={builtProduct}
          order={built.order}
          previewUrl={built.url}
          previewName={built.filename}
          summary={built.summary}
          downloading={pending === 'download'}
          onDownload={() => void download()}
          onEdit={built.product === 'custom-photo' ? () => setEditing(true) : undefined}
        />
      ) : null}

      {editing && built ? (
        <PhotoSheetEditor
          brand={brand}
          request={{ order_number: built.order, uploads: built.uploads }}
          previewUrl={built.url}
          adjust={built.adjust}
          applying={pending === 'preview'}
          onApply={adjust => void applyEdits(adjust)}
          onClose={() => setEditing(false)}
        />
      ) : null}

      {manualBuild ? (
        <BuildFirstResult
          key={`manual-${manualBuild.run}`}
          brand={brand}
          product={MANUAL_PRODUCT}
          order=""
          subject={manualBuild.subject}
          request={manualBuild.request}
        />
      ) : null}

      {buildFirst && buildFirstOption ? (
        <BuildFirstResult
          key={buildFirst.run}
          brand={brand}
          product={buildFirstOption.product}
          order={buildFirst.order}
          request={optionBuildRequest(buildFirstOption, buildFirst.order)}
        />
      ) : null}
    </div>
  )
}

/** The two frame photos to upload, or the first thing to fix. */
function frameSides(photos: FramePhotos): FrameSides | { error: string } {
  const problem = photos.left.problem ?? photos.right.problem
  if (problem) return { error: problem }
  if (!photos.left.blob) return { error: 'Choose the left photo.' }
  if (!photos.right.blob) return { error: 'Choose the right photo.' }
  if (photos.left.blob.size + photos.right.blob.size > MAX_UPLOAD_TOTAL_BYTES) {
    return { error: 'The two photos are too large together; use smaller images.' }
  }
  return { left: photos.left.blob, right: photos.right.blob }
}

/** A field's value as it will be sent: a choice left alone is its default. */
function manualValue(f: ManualField, values: Record<string, string>): string {
  return values[f.key] ?? (f.options ? f.default : '')
}

/**
 * The image rows as uploads, or the first thing to fix. A row left entirely
 * empty is ignored.
 */
function sheetUploads(rows: CustomPhoto[]): SheetUpload[] | { error: string } {
  const out: SheetUpload[] = []
  for (const [i, r] of rows.entries()) {
    const orders = r.orders.trim()
    if (r.problem) return { error: `Image ${i + 1}: ${r.problem}` }
    if (!r.blob && !orders) continue
    if (!r.blob) return { error: `Image ${i + 1}: choose the image file.` }
    if (!orders) return { error: `Image ${i + 1}: enter the order it belongs to.` }
    out.push({ blob: r.blob, orders })
  }
  const total = out.reduce((sum, u) => sum + u.blob.size, 0)
  if (total > MAX_UPLOAD_TOTAL_BYTES) {
    return { error: 'The images are too large together; build them in two runs.' }
  }
  return out
}
