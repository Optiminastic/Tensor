'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type JSX } from 'react'

import {
  assignProductDesign,
  loadDesignFields,
  type DesignFields,
} from '@/app/dashboard/[brand]/production/design-fields-actions'
import { ColourPartsPanel } from '@/components/production/colour-parts-panel'
import { useDesignTemplates } from '@/components/production/design-templates-context'
import { FieldMapEditor } from '@/components/production/field-map-editor'
import { TemplateUploadButton } from '@/components/production/template-upload-button'
import { printsReadyModel, VariantDesignRows } from '@/components/production/variant-design-rows'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { isReadyModel } from '@/lib/template-sections'
import type { DesignTemplate, ProductPart, RegistryProductDetail } from '@/lib/validators/registry'

interface DesignPartEditorProps {
  brand: string
  product: RegistryProductDetail
  part: ProductPart
  /** Which file each SKU's customer preview is drawn from, by SKU. Passed in
   *  rather than read here: the panel above shows every colourway at once and
   *  already asked for it. */
  previewBySKU: Record<string, string>
  /** Called after a change the parts list needs to reflect. */
  onChanged: () => void
}

/**
 * One of the things a product prints: its file, and the fields that fill it.
 *
 * The two halves are together because neither is any use alone, and half a
 * configuration is the failure worth making visible: a file with no mapping
 * renders the same model for every customer, and a mapping with no file
 * renders nothing. Both said so only in a log line before this.
 */
export function DesignPartEditor({
  brand,
  product,
  part,
  previewBySKU,
  onChanged,
}: DesignPartEditorProps): JSX.Element {
  const [fields, setFields] = useState<DesignFields | null>(null)
  const [error, setError] = useState<string | null>(null)
  const templates = useDesignTemplates()

  useEffect(() => {
    let cancelled = false
    setFields(null)
    setError(null)
    void loadDesignFields(brand, product.code, {
      role: part.role,
      template_key: part.template_key,
    }).then(res => {
      if (cancelled) return
      if (!res.ok) {
        setError(res.error ?? 'Could not load the design fields.')
        return
      }
      setFields(res.data ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [brand, product.code, part.role, part.template_key])

  if (error) {
    return (
      <p role="alert" className="text-danger text-sm">
        {error}
      </p>
    )
  }
  if (!fields) {
    return <p className="text-muted-foreground text-sm">Loading…</p>
  }
  const readyOnly = printsOnlyReadyModels({
    product,
    part,
    productTemplate: fields.template_key,
    templates,
  })

  return (
    <div className="border-border flex flex-col gap-4 rounded-md border p-3">
      {/* ONE PICKER, NOT BOTH. This showed the product-wide file AND a row
          per SKU at the same time, for every part, and nothing on screen
          said which of the two was meant to win - so a product configured
          per SKU still displayed an empty "Prints from" above it reading
          "Nothing prints this", which is not true and is the first thing
          anybody looked at. The part now says which way it is organised and
          the panel shows that one. */}
      {part.per_variant ? null : (
        <TemplateSection
          brand={brand}
          productCode={product.code}
          part={part}
          fields={fields}
          onChanged={onChanged}
        />
      )}

      {readyOnly ? (
        <p className="border-border text-muted-foreground border-t pt-3 text-sm text-pretty">
          This prints its <span className="font-mono text-xs">.3mf</span> as it is. Nothing is
          personalised or built for an order, and the colours come from the file itself.
        </p>
      ) : (
        <div className="border-border flex flex-col gap-2 border-t pt-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-medium">Personalisation fields</h3>
            <p className="text-muted-foreground text-xs">
              What the customer types, and where it goes in this file.
            </p>
          </div>

          {/* Said in full, because until recently this was a dead end: the
            dropdown is built from THIS product's own orders, so a design that
            has not sold could not be mapped at all. Both ways out are named
            here rather than left to be discovered. */}
          {fields.properties.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No recent order has carried a personalisation field for this product&rsquo;s SKUs —
              either none needs one, or nothing has sold yet. You can still map it: choose{' '}
              <span className="text-foreground">Type a field name…</span> and enter the
              storefront&rsquo;s own wording, or add{' '}
              <span className="font-mono text-xs">@from</span> comments to the{' '}
              <span className="font-mono text-xs">.scad</span> and press Suggest mapping.
            </p>
          ) : null}

          <FieldMapEditor
            brand={brand}
            productCode={product.code}
            role={part.role}
            properties={fields.properties}
            params={fields.params}
            maps={fields.maps}
            onSaved={onChanged}
          />
        </div>
      )}

      {/* Colour is the other half of a design file, and the half that had no
          configuration at all: the renderer painted PART="base" white and
          PART="text" the customer's colour, full stop. */}
      <div className="border-border/70 border-t pt-4">
        {/* Each SKU's own file and mapping, under the product-wide default
            it overrides. Below rather than above, because the default is
            what most products need and all a plank ever needs. */}
        {part.per_variant ? (
          <div className="border-border/70 border-t pt-4">
            <VariantDesignRows
              brand={brand}
              productCode={product.code}
              role={part.role}
              variants={product.variants}
              previewBySKU={previewBySKU}
              productTemplate={fields.template_key}
              onChanged={onChanged}
            />
          </div>
        ) : null}

        {readyOnly ? null : (
          <ColourPartsPanel
            brand={brand}
            productCode={product.code}
            role={part.role}
            variants={product.variants}
          />
        )}
      </div>

      {readyOnly ? null : <Readiness fields={fields} />}
    </div>
  )
}

/**
 * Whether this part prints nothing but ready models: the product-wide file is
 * a .3mf, or - organised per SKU - every SKU names a .3mf. Then nothing is
 * built for an order and the build's settings do not apply.
 */
interface ReadyOnlyInput {
  product: RegistryProductDetail
  part: ProductPart
  productTemplate: string
  templates: DesignTemplate[]
}

function printsOnlyReadyModels({
  product,
  part,
  productTemplate,
  templates,
}: ReadyOnlyInput): boolean {
  if (!part.per_variant) return isReadyModel(templates.find(t => t.key === productTemplate))
  const active = product.variants.filter(v => (v.sku ?? '').trim() !== '' && v.status !== 'retired')
  return active.length > 0 && active.every(v => printsReadyModel(v, part.role, templates))
}

interface TemplateSectionProps {
  brand: string
  productCode: string
  part: ProductPart
  fields: DesignFields
  onChanged: () => void
}

/**
 * The .scad this part prints from, for every SKU that does not name its own.
 *
 * THE PRODUCT-WIDE DEFAULT, and it stays the default for the reason it was
 * written: every colour of a plank prints from the same file and differs by
 * filament, which is not geometry. Choosing it twenty times, once per SKU, is
 * nineteen chances to get one wrong.
 *
 * What changed is that a SKU may now overrule it. A product whose colourways
 * are genuinely different geometry - three Diwali holders whose back, outline,
 * text and cup are three different palettes - gives each SKU its own file
 * below, with its colours already in it, instead of expressing the difference
 * as nine colour rows typed by hand. Setting a file here still points every
 * SKU that has not overridden it.
 */
function TemplateSection({
  brand,
  productCode,
  part,
  fields,
  onChanged,
}: TemplateSectionProps): JSX.Element {
  const router = useRouter()
  const templates = useDesignTemplates()
  const [choice, setChoice] = useState(fields.template_key)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const conflicting = part.conflicting ?? []

  async function link(key: string): Promise<void> {
    setError(null)
    setPending(true)
    const res = await assignProductDesign(brand, productCode, {
      role: part.role,
      template_key: key,
    })
    setPending(false)
    if (!res.ok) {
      setError(res.error ?? 'Could not set the design.')
      return
    }
    onChanged()
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-medium">Design file</h3>
        <p className="text-muted-foreground text-xs">
          {conflicting.length > 0
            ? `This product's SKUs do not agree: their ${part.role} prints from ${conflicting.length} different files.`
            : fields.template_key === ''
              ? `Nothing prints the ${part.role} yet.`
              : `Every variant's ${part.role} prints from ${fields.template_key}.`}
        </p>
      </div>

      {/* Said before the control that would overwrite it, because that is the
          obvious next click and it takes all of them at once. */}
      {conflicting.length > 0 ? (
        <p className="bg-warning-subtle text-warning rounded-md px-3 py-2 text-xs">
          <span className="font-medium">{conflicting.join(', ')}</span> — choosing one below points
          every SKU at it. The files they print from now are kept and can be read back, but nothing
          here will tell you which SKU had which.
        </p>
      ) : null}

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-56 flex-1 flex-col gap-1">
          <span className="text-muted-foreground text-xs">Prints from</span>
          <Select value={choice} onChange={e => setChoice(e.target.value)} disabled={pending}>
            {/* A REAL CHOICE, not a placeholder. Returning a product to
                "nothing prints this" is what frees a design file to be
                removed, and it is the state every freshly imported product is
                already in. */}
            <option value="">
              {fields.template_key === '' ? 'Choose a template…' : 'Nothing prints this'}
            </option>
            {templates.map(t => (
              <option key={t.key} value={t.key}>
                {t.key}
                {t.source === 'uploaded' ? ` · v${t.version}` : ' · built in'}
              </option>
            ))}
          </Select>
        </label>
        <Button
          size="sm"
          disabled={pending || choice === fields.template_key}
          onClick={() => void link(choice)}
        >
          {pending ? 'Saving…' : choice === '' ? 'Stop printing this' : 'Use this file'}
        </Button>
        {fields.template_key === '' ? null : (
          <TemplateUploadButton
            brand={brand}
            templateKey={fields.template_key}
            label="Replace file"
          />
        )}
      </div>

      {fields.template_key === '' ? null : (
        <p className="text-subtle-foreground text-xs">
          {fields.params.length > 0
            ? `${fields.params.length} variables declared.`
            : 'This file declares no variables Tensor can read, so nothing can be mapped into it.'}
        </p>
      )}

      {error ? (
        <p role="alert" className="text-danger text-xs">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Whether this part can actually render, said in one line.
 *
 * Half a configuration is worse than none, because it looks finished. A file
 * with no mapping prints the same model for every customer; a mapping with no
 * file prints nothing. Both are reachable in two clicks.
 */
function Readiness({ fields }: { fields: DesignFields }): JSX.Element {
  const hasTemplate = fields.template_key !== ''
  const hasMapping = fields.maps.length > 0
  const optional = fields.maps.filter(m => !m.required).length

  let tone = 'text-muted-foreground'
  let message: string
  if (hasTemplate && hasMapping) {
    tone = 'text-success'
    const required = fields.maps.length - optional
    message =
      `Ready: this part renders from ${fields.template_key} with ${required} required ` +
      `field${required === 1 ? '' : 's'}` +
      (optional > 0 ? ` and ${optional} optional.` : '.')
  } else if (hasTemplate) {
    tone = 'text-warning'
    message =
      'No fields are mapped, so every order renders the same model — the template’s own defaults.'
  } else if (hasMapping) {
    tone = 'text-warning'
    message = 'Fields are mapped but no file prints them, so this part renders nothing.'
  } else {
    message = 'Not configured. No job is created for this part.'
  }

  return (
    <p role="status" className={`border-border border-t pt-3 text-xs ${tone}`}>
      {message}
    </p>
  )
}
