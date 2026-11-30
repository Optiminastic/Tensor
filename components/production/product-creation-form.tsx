'use client'

import { ImagePlus } from 'lucide-react'
import { useEffect, useState, type FormEvent, type JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import { BuildFirstResult } from '@/components/production/build-first-result'
import { ManualSection } from '@/components/production/manual-section'
import { ProductCreationResult } from '@/components/production/product-creation-result'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useManualProducts } from '@/hooks/use-manual-products'
import {
  buildProductFile,
  CREATABLE_PRODUCTS,
  MANUAL_PRODUCT,
  saveBlob,
} from '@/lib/product-creation'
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

  // The preview is a blob URL; release it when it is replaced or the page goes.
  useEffect(() => () => (built ? URL.revokeObjectURL(built.url) : undefined), [built])

  const chosen = CREATABLE_PRODUCTS.find(p => p.value === product) ?? CREATABLE_PRODUCTS[0]
  const builtProduct = CREATABLE_PRODUCTS.find(p => p.value === built?.product)
  const buildFirstProduct = CREATABLE_PRODUCTS.find(p => p.value === buildFirst?.product)

  function submitManual(): void {
    const missing = fields.find(f => f.required && !(values[f.key] ?? '').trim())
    if (missing) {
      setError(`Fill in ${missing.key}.`)
      return
    }
    if (!manual.variant) return
    const filled = Object.fromEntries(
      fields.map(f => [f.key, (values[f.key] ?? '').trim()]).filter(([, v]) => v !== ''),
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
    setPending('preview')
    const res = await buildProductFile(brand, product, { order_number: order, format: 'png' })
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
    })
  }

  async function download(): Promise<void> {
    if (!built || !builtProduct) return
    setError(null)
    setPending('download')
    const res = await buildProductFile(brand, built.product, {
      order_number: built.order,
      format: builtProduct.download.format,
    })
    setPending(null)
    if ('error' in res) {
      setError(res.error)
      return
    }
    saveBlob(res.blob, res.filename)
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
                {CREATABLE_PRODUCTS.map(p => (
                  <SelectItem key={p.value} id={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </Select>
            )}
          </Field>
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
                  : 'T3DPS-116597 or just 116597.'
              }
              required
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
          {error ? (
            <p role="alert" className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm">
              {error}
            </p>
          ) : null}
          <Button
            type="submit"
            disabled={
              pending !== null ||
              (manual.enabled ? !manual.variant || fields.length === 0 : orderNumber.trim() === '')
            }
          >
            <ImagePlus className="size-4" aria-hidden />
            {pending === 'preview'
              ? chosen?.multiOrder
                ? 'Building… (fetching every photo)'
                : 'Building… (fetching the photo)'
              : 'Submit'}
          </Button>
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

      {buildFirst && buildFirstProduct ? (
        <BuildFirstResult
          key={buildFirst.run}
          brand={brand}
          product={buildFirstProduct}
          order={buildFirst.order}
        />
      ) : null}
    </div>
  )
}
