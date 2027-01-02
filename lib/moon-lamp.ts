import { z } from 'zod'

/**
 * The Night Lamp and the 3D Moon Lamp, built by Tensor-Core from an order's
 * photo (file-1) and text (text-moon), or from a photo, text and size the
 * operator enters instead.
 */

export type LampProduct = 'night-lamp' | 'moon-lamp'

export interface LampRequest {
  product: LampProduct
  orderNumber: string
  /** png for the preview; the Night Lamp's 3MF is built in the request too. */
  format: 'png' | '3mf'
  /** The manual form: with it, anything left empty is read from the order. */
  manual: boolean
  text: string
  /** The moon's size in inches; empty keeps the order's SKU size. */
  size: '' | '4' | '5' | '6'
  photo: Blob | null
}

/** What Tensor-Core used, from the X-Moon-Lamp header. */
export const LampSummarySchema = z.object({
  order: z.string(),
  size: z.number().optional(),
  text: z.string(),
  has_photo: z.boolean(),
  /** The moon's stored photo, which its background 3MF build is asked with. */
  photo_ref: z.string().optional(),
})

export type LampSummary = z.infer<typeof LampSummarySchema>

/** A lamp preview on the page, and the request it was made with (sent again for the 3MF). */
export type LampBuilt = {
  url: string
  filename: string
  summary: LampSummary | null
  request: LampRequest
}

export type LampResult =
  | { blob: Blob; filename: string; summary: LampSummary | null }
  | { error: string }

function parseSummary(header: string | null): LampSummary | null {
  if (!header) return null
  try {
    const parsed = LampSummarySchema.safeParse(JSON.parse(header))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** JSON for an order as it is; a multipart form for the manual form. */
function body(req: LampRequest): RequestInit {
  const order = req.orderNumber.trim()
  if (!req.manual) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_number: order, format: req.format }),
    }
  }
  const form = new FormData()
  form.set('format', req.format)
  if (order) {
    form.set('order_number', order)
    form.set('from_order', 'true')
  }
  if (req.text.trim()) form.set('text', req.text.trim())
  if (req.product === 'moon-lamp' && req.size) form.set('size', req.size)
  if (req.photo) form.set('image_1', req.photo, 'photo.jpg')
  return { body: form }
}

/** Asks Tensor-Core for a lamp's preview PNG (or the Night Lamp's 3MF). */
export async function buildLamp(brand: string, req: LampRequest): Promise<LampResult> {
  const res = await fetch(
    `/api/product-creation/${encodeURIComponent(brand)}/${encodeURIComponent(req.product)}`,
    { method: 'POST', ...body(req) },
  )
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the lamp.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `${req.product}.${req.format}`
  return {
    blob: await res.blob(),
    filename,
    summary: parseSummary(res.headers.get('X-Moon-Lamp')),
  }
}

/**
 * The moon's background 3MF build, asked with what its manual preview was
 * made from - the stored photo, the text and the size.
 */
export function manualMoonBuildRequest(orderNumber: string, summary: LampSummary): string {
  return JSON.stringify({
    order_number: orderNumber.trim(),
    format: '3mf',
    manual: { size: summary.size ?? 0, text: summary.text, photo_ref: summary.photo_ref ?? '' },
  })
}
