import { z } from 'zod'

import { NO_ADJUST, type SecretAdjust } from '@/lib/secret-frame'

/**
 * The Memory Roll's print file, built by Tensor-Core from an order (its can
 * colour, the two names, the number of photos and photo-1 to photo-8) or from
 * values the operator enters. Page 1 is the film strip on A3 glossy paper,
 * page 2 the can's sticker and the making notes on A4 sticker paper.
 */

export const MIN_ROLL_PHOTOS = 4
export const MAX_ROLL_PHOTOS = 8

/** The three cans, in the store's swatch order: Option 1 is red, 2 pink, 3 golden. */
export const ROLL_COLOURS = [
  { key: 'red', label: 'Red (pink lids, gold tab)' },
  { key: 'pink', label: 'Pink (red lids, gold tab)' },
  { key: 'golden', label: 'Golden (black lids, black tab)' },
] as const

export type RollColour = (typeof ROLL_COLOURS)[number]['key']

export const NO_ROLL_ADJUSTS: SecretAdjust[] = Array.from({ length: MAX_ROLL_PHOTOS }, () => ({
  ...NO_ADJUST,
}))

export interface MemoryRollRequest {
  orderNumber: string
  format: 'png' | 'pdf'
  /** Values the operator entered; without them everything is the order's. */
  manual: null | {
    /** Empty keeps the order's colour. */
    colour: RollColour | ''
    name1: string
    name2: string
    /** 4-8, or 0 for the order's count. */
    count: number
    /** Words on the last frame; empty prints "To be continued…". */
    end: string
    /** Optional words under each photo. */
    captions: string[]
    /** Photo 1 to 8; null keeps the order's. */
    photos: (Blob | null)[]
  }
  adjusts: SecretAdjust[]
}

/** What Tensor-Core used, from the X-Memory-Roll header. */
export const MemoryRollSummarySchema = z.object({
  order: z.string(),
  colour: z.string(),
  colour_name: z.string(),
  lids: z.string(),
  tab: z.string(),
  name_1: z.string(),
  name_2: z.string(),
  photos: z.number(),
  /** The strip's length, and how many glued pieces it prints in on A3. */
  strip_mm: z.number(),
  pieces: z.number(),
  /** Per photo: blurry when under 150 dpi in its 50 mm frame. */
  photo_quality: z.array(z.enum(['sharp', 'blurry'])),
})

export type MemoryRollSummary = z.infer<typeof MemoryRollSummarySchema>

export type MemoryRollResult =
  | { blob: Blob; filename: string; summary: MemoryRollSummary | null }
  | { error: string }

function parseSummary(header: string | null): MemoryRollSummary | null {
  if (!header) return null
  try {
    const parsed = MemoryRollSummarySchema.safeParse(JSON.parse(header))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

function adjustsJSON(adjusts: SecretAdjust[]): { zoom: number; pan_x: number; pan_y: number }[] {
  return adjusts.map(a => ({ zoom: a.zoom, pan_x: a.panX, pan_y: a.panY }))
}

/**
 * The request as JSON for an order alone, or as a multipart form when the
 * operator entered values or photos. With an order number the form asks the
 * backend to read the order and replace only what was entered.
 */
function body(req: MemoryRollRequest): RequestInit {
  const order = req.orderNumber.trim()
  const m = req.manual
  if (!m) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: order,
        format: req.format,
        photos: adjustsJSON(req.adjusts),
      }),
    }
  }
  const form = new FormData()
  form.set('format', req.format)
  if (order) {
    form.set('order_number', order)
    form.set('from_order', 'true')
  }
  if (m.colour) form.set('colour', m.colour)
  if (m.name1.trim()) form.set('name_1', m.name1.trim())
  if (m.name2.trim()) form.set('name_2', m.name2.trim())
  if (m.count > 0) form.set('photos', String(m.count))
  if (m.end.trim()) form.set('end', m.end.trim())
  m.captions.forEach(c => form.append('caption', c.trim()))
  m.photos.forEach((photo, i) => {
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
export async function buildMemoryRoll(
  brand: string,
  req: MemoryRollRequest,
): Promise<MemoryRollResult> {
  const res = await fetch(`/api/product-creation/${encodeURIComponent(brand)}/memory-roll`, {
    method: 'POST',
    ...body(req),
  })
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the Memory Roll print file.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `MR.${req.format}`
  return {
    blob: await res.blob(),
    filename,
    summary: parseSummary(res.headers.get('X-Memory-Roll')),
  }
}

/**
 * The long edge a Memory Roll photo is shrunk to before upload. A frame is
 * 50 x 38 mm, so 1,200 px is about 600 dpi, and eight photos stay well under
 * the upload limit.
 */
export const ROLL_LONG_EDGE_PX = 1200
