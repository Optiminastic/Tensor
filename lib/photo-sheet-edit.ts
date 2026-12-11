import { requestBody, type SheetRequestBody } from '@/lib/product-creation'
import { type SheetLayout, SheetLayoutSchema } from '@/lib/validators/photo-sheet'

/** One step of an arrow press, as a share of how far the photo can move. */
export const MOVE_STEP = 0.1
/** One step of zoom, and its limits (Tensor-Core clamps to the same). */
export const ZOOM_STEP = 0.25
export const MIN_ZOOM = 1
export const MAX_ZOOM = 4

function sheetUrl(brand: string): string {
  return `/api/product-creation/${encodeURIComponent(brand)}/custom-photo`
}

async function detailOf(res: Response, fallback: string): Promise<string> {
  const payload = (await res.json().catch(() => ({}))) as { detail?: unknown }
  return typeof payload.detail === 'string' && payload.detail ? payload.detail : fallback
}

/** Where every photo's box sits on the sheet preview. */
export async function fetchSheetLayout(
  brand: string,
  body: Omit<SheetRequestBody, 'format' | 'key'>,
): Promise<SheetLayout | { error: string }> {
  const res = await fetch(sheetUrl(brand), {
    method: 'POST',
    ...requestBody({ ...body, format: 'layout' }),
  })
  if (!res.ok) return { error: await detailOf(res, 'Could not read the sheet layout.') }
  const parsed = SheetLayoutSchema.safeParse(await res.json().catch(() => null))
  return parsed.success ? parsed.data : { error: 'The sheet layout could not be read.' }
}

/** One photo alone in its box, drawn with the edits so far. */
export async function fetchSheetTile(
  brand: string,
  body: Omit<SheetRequestBody, 'format'> & { key: string },
  signal?: AbortSignal,
): Promise<Blob | { error: string }> {
  const res = await fetch(sheetUrl(brand), {
    method: 'POST',
    signal,
    ...requestBody({ ...body, format: 'tile' }),
  })
  if (!res.ok) return { error: await detailOf(res, 'Could not draw the photo.') }
  return res.blob()
}

/** A value kept within lo..hi, rounded so repeated presses do not drift. */
export function within(v: number, lo: number, hi: number): number {
  return Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100
}
