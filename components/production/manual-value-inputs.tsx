'use client'

import { useEffect, useState, type JSX } from 'react'

import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { fetchManualFields } from '@/lib/product-creation'
import type { ManualField } from '@/lib/validators/manual-build'

interface ManualValueInputsProps {
  brand: string
  sku: string
  values: Record<string, string>
  onChange: (values: Record<string, string>) => void
  /** The inputs once loaded, so the form can check the required ones. */
  onFields: (fields: ManualField[]) => void
}

/**
 * One text input per field the registry maps for this SKU: the Dual Name
 * Plank asks for its two names and its colour, and nothing else. A field the
 * registry fixes is not asked for.
 */
export function ManualValueInputs({
  brand,
  sku,
  values,
  onChange,
  onFields,
}: ManualValueInputsProps): JSX.Element {
  const [fields, setFields] = useState<ManualField[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    setFields(null)
    setError(null)
    void fetchManualFields(brand, sku).then(res => {
      if (!live) return
      if ('error' in res) {
        setError(res.error)
        onFields([])
        return
      }
      setFields(res.fields)
      onFields(res.fields)
    })
    return () => {
      live = false
    }
    // onFields is the parent's setter; the inputs depend on the SKU alone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, sku])

  if (error) {
    return (
      <p role="alert" className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm">
        {error}
      </p>
    )
  }
  if (!fields) return <p className="text-muted-foreground text-sm">Loading the inputs…</p>
  if (fields.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Every value of this product is fixed in the registry; there is nothing to fill in.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      {fields.map((f, i) => {
        const id = `pc-manual-${i}`
        return (
          <Field
            key={f.key}
            label={sentenceCase(f.key)}
            htmlFor={id}
            required={f.required}
            hint={hintFor(f)}
          >
            {f.options ? (
              <Select
                id={id}
                value={values[f.key] ?? f.default}
                onChange={e => onChange({ ...values, [f.key]: e.target.value })}
              >
                {f.options.map(o => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                id={id}
                value={values[f.key] ?? ''}
                onChange={e => onChange({ ...values, [f.key]: e.target.value })}
                placeholder={f.default || undefined}
                inputMode={f.value_type === 'number' ? 'decimal' : undefined}
                maxLength={f.max_runes ?? undefined}
                autoComplete="off"
              />
            )}
          </Field>
        )
      })}
    </div>
  )
}

/** What a choice does to the model, in the shop's words. */
const OPTION_HINTS: Record<string, string> = {
  side_hearts:
    '1 heart sits at the right-hand end, 2 hearts at both ends; a charm adds the peg pair at the right-hand end and fits names of up to 10 letters.',
}

/** "step 2 first name" → "Step 2 first name". */
function sentenceCase(key: string): string {
  const k = key.trim()
  return k.charAt(0).toUpperCase() + k.slice(1)
}

function hintFor(f: ManualField): string {
  if (f.options) return OPTION_HINTS[f.variable] ?? `Sets ${f.variable}`
  const parts = [`Sets ${f.variable}`]
  if (f.parts.length > 1) parts.push(`on the ${f.parts.join(', ')}`)
  if (f.max_runes) parts.push(`at most ${f.max_runes} characters`)
  if (!f.required && f.default) parts.push(`left empty: ${f.default}`)
  return parts.join(' · ')
}
