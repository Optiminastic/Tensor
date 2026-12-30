import { z } from 'zod'

import { NO_ADJUST, type SecretAdjust } from '@/lib/secret-frame'

/**
 * The Love Couple Frame's photo page, built by Tensor-Core from an order (its
 * phrase, the two names and photo-1 to photo-4) or from values the operator
 * enters. The print PDF is one A4 landscape page with the 144 x 206 mm page on
 * the left, for glossy photo paper.
 */

/** The five phrases a customer picks from, as the store and the maker list them. */
export const COUPLE_PHRASES = [
  { number: 1, title: 'I love you', subtitle: 'More than yesterday' },
  { number: 2, title: 'Miss you', subtitle: 'Far away, close at heart' },
  { number: 3, title: 'My Valentine', subtitle: 'Today and every day' },
  { number: 4, title: 'Forever us', subtitle: 'Our story so far' },
  { number: 5, title: 'Two souls', subtitle: 'One beautiful journey' },
] as const

/** Where each photo goes on the page, in the store's order. */
export const COUPLE_PHOTO_PLACES = [
  'Photo 1: the big one, top right',
  'Photo 2: top left',
  'Photo 3: bottom left',
  'Photo 4: bottom right',
] as const

export type CoupleAdjusts = [SecretAdjust, SecretAdjust, SecretAdjust, SecretAdjust]

export const NO_COUPLE_ADJUSTS: CoupleAdjusts = [NO_ADJUST, NO_ADJUST, NO_ADJUST, NO_ADJUST]

export interface CoupleFrameRequest {
  orderNumber: string
  format: 'png' | 'pdf'
  /** Values the operator entered; without them everything is the order's. */
  manual: null | {
    /** 1-5, or 0 for the order's phrase. */
    phrase: number
    /** Empty keeps the order's name. */
    name1: string
    name2: string
    /** Photo 1 to 4; null keeps the order's. */
    photos: [Blob | null, Blob | null, Blob | null, Blob | null]
  }
  adjusts: CoupleAdjusts
}

/** What Tensor-Core used, from the X-Love-Couple-Frame header. */
export const CoupleFrameSummarySchema = z.object({
  order: z.string(),
  phrase: z.number(),
  phrase_title: z.string(),
  phrase_subtitle: z.string(),
  name_1: z.string(),
  name_2: z.string(),
  /** The line as printed: "Name1 & Name2", first letters capital. */
  names_line: z.string(),
  /** True when long names had to be printed small. */
  names_small: z.boolean(),
  /** Per photo, by the maker's rule: sharp, soft, blurry or none. */
  photo_quality: z.array(z.enum(['sharp', 'soft', 'blurry', 'none'])),
})

export type CoupleFrameSummary = z.infer<typeof CoupleFrameSummarySchema>

export type CoupleFrameResult =
  | { blob: Blob; filename: string; summary: CoupleFrameSummary | null }
  | { error: string }

function parseSummary(header: string | null): CoupleFrameSummary | null {
  if (!header) return null
  try {
    const parsed = CoupleFrameSummarySchema.safeParse(JSON.parse(header))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/**
 * The request as JSON for an order alone, or as a multipart form when the
 * operator entered values or photos. With an order number the form asks the
 * backend to read the order and replace only what was entered.
 */
function body(req: CoupleFrameRequest): RequestInit {
  const order = req.orderNumber.trim()
  if (!req.manual) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: order,
        format: req.format,
        photos: req.adjusts.map(a => ({ zoom: a.zoom, pan_x: a.panX, pan_y: a.panY })),
      }),
    }
  }
  const form = new FormData()
  form.set('format', req.format)
  if (order) {
    form.set('order_number', order)
    form.set('from_order', 'true')
  }
  if (req.manual.phrase > 0) form.set('phrase', String(req.manual.phrase))
  if (req.manual.name1.trim()) form.set('name_1', req.manual.name1.trim())
  if (req.manual.name2.trim()) form.set('name_2', req.manual.name2.trim())
  req.manual.photos.forEach((photo, i) => {
    if (photo) form.set(`image_${i + 1}`, photo, `photo-${i + 1}.jpg`)
  })
  req.adjusts.forEach((a, i) => {
    form.set(`photo${i + 1}_zoom`, String(a.zoom))
    form.set(`photo${i + 1}_pan_x`, String(a.panX))
    form.set(`photo${i + 1}_pan_y`, String(a.panY))
  })
  return { body: form }
}

/** Asks Tensor-Core for the preview PNG or the print PDF. */
export async function buildCoupleFrame(
  brand: string,
  req: CoupleFrameRequest,
): Promise<CoupleFrameResult> {
  const res = await fetch(`/api/product-creation/${encodeURIComponent(brand)}/love-couple-frame`, {
    method: 'POST',
    ...body(req),
  })
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the Love Couple Frame page.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `LCF.${req.format}`
  return {
    blob: await res.blob(),
    filename,
    summary: parseSummary(res.headers.get('X-Love-Couple-Frame')),
  }
}
