import { z } from 'zod'

/**
 * The Secret Message Frame's paper, built by Tensor-Core from an order (its
 * Light, message and two photos) or from values the operator enters.
 *
 * The print PDF is one A4 landscape page. Light OFF: the photo sheet alone, on
 * the left. Light ON: the secret words sheet beside it on the right, which
 * only shows when the frame is lit.
 */

/** The five messages a customer picks from: light off, then lit. */
export const SECRET_MESSAGES = [
  { number: 1, off: 'I Love You', on: 'Every Day I Love You A Little More' },
  { number: 2, off: 'Forever With You', on: 'Even Forever Is Too Short With You' },
  { number: 3, off: 'Don’t Go', on: 'Don’t Ever Let Go Of My Hand' },
  { number: 4, off: 'My Love', on: 'My Heart Learned To Love Because Of You' },
  { number: 5, off: 'Love You', on: 'I’ll Love You Today Tomorrow And Always' },
] as const

/** What the operator set; "order" keeps the order's own value. */
export type SecretLight = 'order' | 'on' | 'off'

/** One photo's zoom (1 = just fills its box) and position (-1 .. 1). */
export type SecretAdjust = { zoom: number; panX: number; panY: number }

export const NO_ADJUST: SecretAdjust = { zoom: 1, panX: 0, panY: 0 }

export interface SecretFrameRequest {
  orderNumber: string
  format: 'png' | 'pdf'
  /** Values the operator entered; without them everything is the order's. */
  manual: null | {
    light: SecretLight
    /** 1-5, or 0 for the order's message. */
    message: number
    top: Blob | null
    bottom: Blob | null
  }
  top: SecretAdjust
  bottom: SecretAdjust
}

/** What Tensor-Core used, from the X-Secret-Frame header. */
export const SecretFrameSummarySchema = z.object({
  order: z.string(),
  light: z.enum(['ON', 'OFF']),
  message: z.number(),
  message_off: z.string(),
  message_on: z.string(),
  /** 1: the photo sheet; 2: the photo sheet and the secret words, side by side. */
  sheets: z.number(),
})

export type SecretFrameSummary = z.infer<typeof SecretFrameSummarySchema>

export type SecretFrameResult =
  | { blob: Blob; filename: string; summary: SecretFrameSummary | null }
  | { error: string }

function parseSummary(header: string | null): SecretFrameSummary | null {
  if (!header) return null
  try {
    const parsed = SecretFrameSummarySchema.safeParse(JSON.parse(header))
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
function body(req: SecretFrameRequest): RequestInit {
  const order = req.orderNumber.trim()
  const adjust = (a: SecretAdjust): { zoom: number; pan_x: number; pan_y: number } => ({
    zoom: a.zoom,
    pan_x: a.panX,
    pan_y: a.panY,
  })
  if (!req.manual) {
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_number: order,
        format: req.format,
        top: adjust(req.top),
        bottom: adjust(req.bottom),
      }),
    }
  }
  const form = new FormData()
  form.set('format', req.format)
  if (order) {
    form.set('order_number', order)
    form.set('from_order', 'true')
  }
  if (req.manual.light !== 'order') form.set('light', req.manual.light.toUpperCase())
  if (req.manual.message > 0) form.set('message', String(req.manual.message))
  if (req.manual.top) form.set('image_top', req.manual.top, 'top.jpg')
  if (req.manual.bottom) form.set('image_bottom', req.manual.bottom, 'bottom.jpg')
  for (const [side, a] of [
    ['top', req.top],
    ['bottom', req.bottom],
  ] as const) {
    form.set(`${side}_zoom`, String(a.zoom))
    form.set(`${side}_pan_x`, String(a.panX))
    form.set(`${side}_pan_y`, String(a.panY))
  }
  return { body: form }
}

/** Asks Tensor-Core for the preview PNG or the print PDF. */
export async function buildSecretFrame(
  brand: string,
  req: SecretFrameRequest,
): Promise<SecretFrameResult> {
  const res = await fetch(
    `/api/product-creation/${encodeURIComponent(brand)}/secret-message-frame`,
    { method: 'POST', ...body(req) },
  )
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the Secret Message Frame sheets.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `SMF.${req.format}`
  return {
    blob: await res.blob(),
    filename,
    summary: parseSummary(res.headers.get('X-Secret-Frame')),
  }
}
