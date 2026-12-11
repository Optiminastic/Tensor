import { z } from 'zod'

/** A registry product Product Creation can make from typed values. */
export const ManualProductSchema = z.object({
  code: z.string(),
  name: z.string(),
  variants: z.array(z.object({ sku: z.string(), name: z.string() })),
})

export type ManualProduct = z.infer<typeof ManualProductSchema>

export const ManualProductsSchema = z.object({ items: z.array(ManualProductSchema) })

/**
 * One input: an order field the registry maps to a .scad variable. `key` is
 * the field's name, and the value is sent back under it.
 */
export const ManualFieldSchema = z.object({
  key: z.string(),
  variable: z.string(),
  value_type: z.string(),
  required: z.boolean(),
  default: z.string(),
  max_runes: z.number().nullable(),
  parts: z.array(z.string()),
  /** When present, the only values the field takes: shown as one choice. */
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
})

export type ManualField = z.infer<typeof ManualFieldSchema>

export const ManualFieldsSchema = z.object({
  product_code: z.string(),
  sku: z.string(),
  fields: z.array(ManualFieldSchema),
})

export type ManualFields = z.infer<typeof ManualFieldsSchema>
