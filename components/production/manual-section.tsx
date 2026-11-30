'use client'

import type { JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import { ManualValueInputs } from '@/components/production/manual-value-inputs'
import { Field } from '@/components/ui/field'
import type { ManualProductsState } from '@/hooks/use-manual-products'
import type { ManualField } from '@/lib/validators/manual-build'

const TRIGGER = 'bg-surface border-border h-10 rounded-xl px-3 text-sm shadow-xs'

interface ManualSectionProps {
  brand: string
  manual: ManualProductsState
  values: Record<string, string>
  onValues: (values: Record<string, string>) => void
  onFields: (fields: ManualField[]) => void
}

/**
 * In place of the order number: the SKU, when the product is sold as more
 * than one, and an input for each field the registry maps for it.
 */
export function ManualSection({
  brand,
  manual,
  values,
  onValues,
  onFields,
}: ManualSectionProps): JSX.Element | null {
  if (manual.error) {
    return (
      <p role="alert" className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm">
        {manual.error}
      </p>
    )
  }
  if (manual.products !== null && manual.products.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        No registry product has a variable mapping yet. Map a product’s fields in the registry
        first.
      </p>
    )
  }
  const product = manual.product
  if (!product) return null
  return (
    <>
      {product.variants.length > 1 ? (
        <Field
          label="Variant"
          hint="Which SKU to make: its own .scad and mapping, when it has one."
        >
          <Select
            aria-label="Variant"
            placeholder="Choose the variant"
            selectedKey={manual.variant?.sku ?? null}
            onSelectionChange={key => {
              if (key === null) return
              manual.chooseVariant(String(key))
              onValues({})
            }}
            className="w-full"
            triggerClassName={TRIGGER}
            popoverClassName="w-(--trigger-width)"
          >
            {product.variants.map(v => (
              <SelectItem key={v.sku} id={v.sku}>
                {v.name} · {v.sku}
              </SelectItem>
            ))}
          </Select>
        </Field>
      ) : null}
      {manual.variant ? (
        <ManualValueInputs
          brand={brand}
          sku={manual.variant.sku}
          values={values}
          onChange={onValues}
          onFields={onFields}
        />
      ) : null}
    </>
  )
}
