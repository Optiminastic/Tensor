import { z } from 'zod'

import type { SecretAdjust } from '@/lib/secret-frame'

/**
 * The Memory Name Stand's photo print, built by Tensor-Core: a polaroid
 * (5 mm white border, 25 mm at the bottom) sized by the name's length -
 * Small 6 x 9 cm up to 9 cm, Medium 9 x 9 cm up to 15 cm, Large 15 x 10 cm
 * up to 22 cm - on one A4 page. From an order it uses the name and the photo.
 */

export type NameStandSize = '' | 'Small' | 'Medium' | 'Large'

export interface NameStandRequest {
  orderNumber: string
  format: 'png' | 'pdf'
  /** Which stand when the order has several, from 1. */
  item: number
  /** Empty keeps the order's name. */
  name: string
  /** Empty picks the size from the name's length. */
  size: NameStandSize
  /** A photo chosen by hand; null keeps the order's. */
  photo: Blob | null
  adjust: SecretAdjust
}

/** What Tensor-Core used, from the X-Name-Stand header. */
export const NameStandSummarySchema = z.object({
  order: z.string(),
  item: z.number(),
  items: z.number(),
  name: z.string(),
  border: z.string(),
  length_mm: z.number(),
  size: z.enum(['Small', 'Medium', 'Large']),
  size_w_mm: z.number(),
  size_h_mm: z.number(),
  size_chosen: z.boolean(),
  box: z.string(),
  photo_dpi: z.number(),
  /** Blurry when the photo is enlarged more than 1.6 times at 300 dpi. */
  photo_quality: z.enum(['sharp', 'blurry']),
})

export type NameStandSummary = z.infer<typeof NameStandSummarySchema>

export type NameStandResult =
  | { blob: Blob; filename: string; summary: NameStandSummary | null }
  | { error: string }

function parseSummary(header: string | null): NameStandSummary | null {
  if (!header) return null
  try {
    const parsed = NameStandSummarySchema.safeParse(JSON.parse(header))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/**
 * JSON for an order with nothing uploaded; a multipart form when a photo was
 * chosen. With an order number the form asks the backend to read the order
 * and replace only what was given.
 */
function body(req: NameStandRequest): RequestInit {
  const order = req.orderNumber.trim()
  const { zoom, panX, panY } = req.adjust
  if (!req.photo) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: order,
        format: req.format,
        item: req.item,
        name: req.name.trim(),
        size: req.size,
        photo: { zoom, pan_x: panX, pan_y: panY },
      }),
    }
  }
  const form = new FormData()
  form.set('format', req.format)
  if (order) {
    form.set('order_number', order)
    form.set('from_order', 'true')
    form.set('item', String(req.item))
  }
  if (req.name.trim()) form.set('name', req.name.trim())
  if (req.size) form.set('size', req.size)
  form.set('image_1', req.photo, 'photo.jpg')
  form.set('photo1_zoom', String(zoom))
  form.set('photo1_pan_x', String(panX))
  form.set('photo1_pan_y', String(panY))
  return { body: form }
}

/** Asks Tensor-Core for the preview PNG or the print PDF. */
export async function buildNameStand(
  brand: string,
  req: NameStandRequest,
): Promise<NameStandResult> {
  const res = await fetch(`/api/product-creation/${encodeURIComponent(brand)}/name-stand`, {
    method: 'POST',
    ...body(req),
  })
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the Memory Name Stand photo print.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `MNS.${req.format}`
  return {
    blob: await res.blob(),
    filename,
    summary: parseSummary(res.headers.get('X-Name-Stand')),
  }
}
