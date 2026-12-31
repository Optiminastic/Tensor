import { z } from 'zod'

import type { SecretAdjust } from '@/lib/secret-frame'

/**
 * The Initials Heart Vase's photo print, built by Tensor-Core: the polaroid
 * card (120 x 160 mm) that slides into the first letter, on one A4 page. From
 * an order it uses the photo, text-line-one and two-line-two (older orders:
 * name-of-photo-1 and -2, no line 2); the operator can replace any of them.
 */

export interface HeartVaseRequest {
  orderNumber: string
  format: 'png' | 'pdf'
  /** Empty keeps the order's text-line-one. */
  line1: string
  /** A date or a few words under the names; empty keeps the order's two-line-two. */
  line2: string
  /** A photo chosen by hand; null keeps the order's. */
  photo: Blob | null
  adjust: SecretAdjust
}

/** What Tensor-Core used, from the X-Heart-Vase header. */
export const HeartVaseSummarySchema = z.object({
  order: z.string(),
  initials: z.string(),
  line_1: z.string(),
  line_2: z.string(),
  photo_dpi: z.number(),
  /** Blurry when under 120 dpi in its 104 x 122 mm window. */
  photo_quality: z.enum(['sharp', 'blurry']),
})

export type HeartVaseSummary = z.infer<typeof HeartVaseSummarySchema>

export type HeartVaseResult =
  | { blob: Blob; filename: string; summary: HeartVaseSummary | null }
  | { error: string }

function parseSummary(header: string | null): HeartVaseSummary | null {
  if (!header) return null
  try {
    const parsed = HeartVaseSummarySchema.safeParse(JSON.parse(header))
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
function body(req: HeartVaseRequest): RequestInit {
  const order = req.orderNumber.trim()
  const { zoom, panX, panY } = req.adjust
  if (!req.photo) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: order,
        format: req.format,
        line_1: req.line1.trim(),
        line_2: req.line2.trim(),
        photo: { zoom, pan_x: panX, pan_y: panY },
      }),
    }
  }
  const form = new FormData()
  form.set('format', req.format)
  if (order) {
    form.set('order_number', order)
    form.set('from_order', 'true')
  }
  if (req.line1.trim()) form.set('line_1', req.line1.trim())
  if (req.line2.trim()) form.set('line_2', req.line2.trim())
  form.set('image_1', req.photo, 'photo.jpg')
  form.set('photo1_zoom', String(zoom))
  form.set('photo1_pan_x', String(panX))
  form.set('photo1_pan_y', String(panY))
  return { body: form }
}

/** Asks Tensor-Core for the preview PNG or the print PDF. */
export async function buildHeartVase(
  brand: string,
  req: HeartVaseRequest,
): Promise<HeartVaseResult> {
  const res = await fetch(`/api/product-creation/${encodeURIComponent(brand)}/heart-vase`, {
    method: 'POST',
    ...body(req),
  })
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the Heart Vase photo print.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `IHV.${req.format}`
  return {
    blob: await res.blob(),
    filename,
    summary: parseSummary(res.headers.get('X-Heart-Vase')),
  }
}
