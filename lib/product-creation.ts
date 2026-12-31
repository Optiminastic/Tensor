import {
  type ManualFields,
  ManualFieldsSchema,
  type ManualProduct,
  ManualProductsSchema,
} from '@/lib/validators/manual-build'
import { type PhotoSheetSummary, parsePhotoSheetSummary } from '@/lib/validators/photo-sheet'

/**
 * The products the Product Creation page can build from an order.
 *
 * Each names its backend endpoint, the file shown as a preview (always a PNG,
 * because looking at it is the check before printing) and the file the floor
 * actually prints from.
 */
export interface CreatableProduct {
  value: string
  label: string
  hint: string
  /**
   * The download beside the preview: the file the printer takes. background
   * means it is built on the production worker - started, polled, then
   * downloaded - because it takes OpenSCAD seconds rather than milliseconds.
   */
  download: { format: 'pdf' | '3mf'; label: string; background?: boolean }
  /**
   * buildFirst: the picture can only be drawn from the finished model, so
   * Submit starts the background build and the preview comes with the file.
   */
  buildFirst?: boolean
  /**
   * parts: a product that prints as several files offers each on its own
   * beside the download, which then holds all of them.
   */
  parts?: readonly { value: string; label: string }[]
  /**
   * multiOrder: the product takes several order numbers, comma separated,
   * and makes one file from all of them.
   */
  multiOrder?: boolean
  /** Shown above the preview. */
  check: string
}

export const CREATABLE_PRODUCTS: readonly CreatableProduct[] = [
  {
    value: 'dnp-photo-frame',
    label: 'DNPF Photo Frame',
    hint: 'Uses the order’s LEFT PHOTO and RIGHT PHOTO: each is cut into 9 strips and interleaved on an A4 page.',
    download: { format: 'pdf', label: 'Download print PDF' },
    check: 'check both faces before printing.',
  },
  {
    value: 'secret-message-frame',
    label: 'Secret Message Frame',
    hint: 'Uses the order’s top-photo, bottom-photo, Light and message. One A4 page: the photo sheet on the left; with Light ON the secret words sheet on the right, which shows only when the frame is lit.',
    download: { format: 'pdf', label: 'Download print PDF' },
    check: 'check both photos and the message before printing.',
  },
  {
    value: 'love-couple-frame',
    label: 'Love Couple Frame',
    hint: 'Uses the order’s phrase, first and second name and photo-1 to photo-4. One A4 page with the photo page on the left, on glossy photo paper.',
    download: { format: 'pdf', label: 'Download print PDF' },
    check: 'check the four photos, the names and the phrase before printing.',
  },
  {
    value: 'memory-roll',
    label: 'Memory Roll',
    hint: 'Uses the order’s can colour, first and second name, number of photos, photo-1 to photo-8, the words under each photo (photo-1-bottom-text …) and last-message-on-roll for the last frame. Page 1: the film strip on A3 glossy paper. Page 2: the can sticker on A4 sticker paper.',
    download: { format: 'pdf', label: 'Download print PDF' },
    check: 'check every photo, the names and the can colour before printing.',
  },
  {
    value: 'heart-vase',
    label: 'Initials Heart Vase – photo print',
    hint: 'Uses the order’s photo, text-line-one and two-line-two: the polaroid card that slides into the first letter, 120 × 160 mm on one A4 page.',
    download: { format: 'pdf', label: 'Download print PDF' },
    check: 'check the photo and the names before printing.',
  },
  {
    value: 'name-stand',
    label: 'Memory Name Stand – photo print',
    hint: 'Uses the order’s name and photo. The name’s length sets the polaroid: Small 6 × 9 cm up to 9 cm, Medium 9 × 9 cm up to 15 cm, Large 15 × 10 cm up to 22 cm, on one A4 page.',
    download: { format: 'pdf', label: 'Download print PDF' },
    check: 'check the photo and the name before printing.',
  },
  {
    value: 'night-lamp',
    label: 'Night Lamp (Moon)',
    hint: 'Uses the order’s photo (file-1) and text (text-moon): the photo on a moon, the text on both sides, printed as a lithophane sphere.',
    download: { format: '3mf', label: 'Download 3MF model' },
    check: 'this is the lamp lit, unrolled - the photo faces front.',
  },
  {
    value: 'moon-lamp',
    label: '3D Moon Lamp (4 / 5 / 6 inch)',
    hint: 'Size from the SKU: 3DMS01-4P / -5P / -6P. Photo (file-1) and text (text-moon) on the moon; the 3MF has the top, the glue-on cap and both stands on one Bambu plate.',
    download: { format: '3mf', label: 'Build 3MF', background: true },
    check: 'this is the moon lit, unrolled - the photo faces front, above the cap seam.',
  },
  {
    value: 'pdnp-front-text',
    label: 'Premium DNP Front Text',
    hint: 'Uses only the order’s front text (STEP 6 - Front Text), inlaid in Arial Bold on the 192.8 mm front plate. The 3MF has the plate and the text as two colours.',
    download: { format: '3mf', label: 'Download 3MF', background: true },
    buildFirst: true,
    check: 'check the spelling of the front text before printing.',
  },
  {
    value: 'soulmate-combo',
    label: 'Soulmate Combo (plank + rose + keychain)',
    hint: 'Three coloured 3MFs from the order: the Dual Name Plank (single heart, letters in the order’s colour, STEP 1–3), the 3D Rose (STEP 4) and the Heart Keychain (STEP 5) in their own colours.',
    download: { format: '3mf', label: 'Download all (ZIP)', background: true },
    buildFirst: true,
    parts: [
      { value: 'plank', label: 'Plank' },
      { value: 'rose', label: 'Rose' },
      { value: 'keychain', label: 'Keychain' },
    ],
    check: 'plank, rose and keychain - check every name before printing.',
  },
  {
    value: 'duo-snap',
    label: 'Duo Snap',
    hint: 'Uses only the order’s TOP NAME, BOTTOM NAME and colour: the two names joined by “&”, outlined and framed in the colour bought, letters in white. The photo is not used.',
    download: { format: '3mf', label: 'Download 3MF', background: true },
    buildFirst: true,
    check: 'the display side, letters up - check both names before printing.',
  },
  {
    value: 'couple-date-plank',
    label: 'Couple Date Plank',
    hint: 'From the registry: the two names, the date and their three colours from the order (name_1, name_2, date, left_name_color, right_name_color, couple_date_color). One coloured 3MF.',
    download: { format: '3mf', label: 'Download 3MF', background: true },
    buildFirst: true,
    check: 'check both names, the date and the colours before printing.',
  },
  {
    value: 'registry',
    label: 'Any registry product (from the order)',
    hint: 'Every item in the order that the registry knows how to make, from its own design file and field mapping. One item gives its 3MF; several give a ZIP of all of them.',
    download: { format: '3mf', label: 'Download file', background: true },
    buildFirst: true,
    check: 'every item the registry makes for this order - check each before printing.',
  },
  {
    value: 'custom-photo',
    label: 'Custom Photo (A4 photo sheets)',
    hint: 'Every customer photo in these orders, at the size set on its product’s Photo print size in the registry, or else the built-in size: DuoSnap 65 × 105 mm, fridge magnet 56.6 × 59.7 mm, Family Crossword by its photo frames (3 → 106 × 80, 4 → 89 × 67, 6 → 71 × 54 mm), social sticker round 51 mm (Large) or 41 mm. Each A4 sheet is filled before the next one starts.',
    download: { format: 'pdf', label: 'Download print PDF' },
    multiOrder: true,
    check:
      'check every photo and its order number, then print at 100% (actual size, not “Fit to page” or 2 pages per sheet) so each photo fits its frame.',
  },
]

export type ProductBuild = {
  id: string
  status: 'queued' | 'building' | 'done' | 'failed'
  filename?: string
  error?: string
}

async function buildRequest(
  url: string,
  init?: RequestInit,
): Promise<ProductBuild | { error: string }> {
  const res = await fetch(url, { cache: 'no-store', ...init })
  const payload = (await res.json().catch(() => ({}))) as ProductBuild & { detail?: string }
  return res.ok ? payload : { error: payload.detail ?? 'Could not reach the build.' }
}

/**
 * Starts a background build of a product's print file, or finds the one
 * already made. `body` is the request as JSON: an order's
 * `{order_number, format}`, or a manual build's `{sku, values}`.
 */
export function startProductBuild(
  brand: string,
  product: string,
  body: string,
): Promise<ProductBuild | { error: string }> {
  return buildRequest(
    `/api/product-creation/${encodeURIComponent(brand)}/${encodeURIComponent(product)}/builds`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body },
  )
}

/** The request body of an order's background build. */
export function orderBuildRequest(orderNumber: string): string {
  return JSON.stringify({ order_number: orderNumber, format: '3mf' })
}

/**
 * The build made from typed values: any registry product with a field
 * mapping, its inputs read from that mapping.
 */
export const MANUAL_PRODUCT: CreatableProduct = {
  value: 'manual',
  label: 'Typed values',
  hint: '',
  download: { format: '3mf', label: 'Download file', background: true },
  buildFirst: true,
  check: 'check every value before printing.',
}

/** The registry products that can be made from typed values. */
export async function fetchManualProducts(
  brand: string,
): Promise<ManualProduct[] | { error: string }> {
  const res = await fetch(`/api/product-creation/${encodeURIComponent(brand)}/manual-inputs`, {
    cache: 'no-store',
  })
  const payload: unknown = await res.json().catch(() => ({}))
  if (!res.ok) return { error: detailOf(payload, 'Could not read the registry products.') }
  const parsed = ManualProductsSchema.safeParse(payload)
  return parsed.success ? parsed.data.items : { error: 'The registry products could not be read.' }
}

/** The inputs one registry SKU takes. */
export async function fetchManualFields(
  brand: string,
  sku: string,
): Promise<ManualFields | { error: string }> {
  const res = await fetch(
    `/api/product-creation/${encodeURIComponent(brand)}/manual-inputs?sku=${encodeURIComponent(sku)}`,
    { cache: 'no-store' },
  )
  const payload: unknown = await res.json().catch(() => ({}))
  if (!res.ok) return { error: detailOf(payload, 'Could not read the product’s inputs.') }
  const parsed = ManualFieldsSchema.safeParse(payload)
  return parsed.success ? parsed.data : { error: 'The product’s inputs could not be read.' }
}

function detailOf(payload: unknown, fallback: string): string {
  const d = (payload as { detail?: unknown } | null)?.detail
  return typeof d === 'string' && d ? d : fallback
}

/** A background build's current state. */
export function readProductBuild(
  brand: string,
  id: string,
): Promise<ProductBuild | { error: string }> {
  return buildRequest(
    `/api/product-creation/${encodeURIComponent(brand)}/builds/${encodeURIComponent(id)}`,
  )
}

/** Where a finished build downloads from. */
export function productBuildFileUrl(brand: string, id: string): string {
  return `/api/product-creation/${encodeURIComponent(brand)}/builds/${encodeURIComponent(id)}/file`
}

export type BuildResult =
  | { blob: Blob; filename: string; summary: PhotoSheetSummary | null }
  | { error: string }

/** A photo uploaded for a photo sheet, and the orders it is for. */
export type SheetUpload = { blob: Blob; orders: string }

/** How the operator moved each photo in its box, by the photo's key. */
export type SheetAdjust = Record<string, { x: number; y: number; zoom: number }>

/** The two photos of a DNP photo frame, uploaded instead of the order's. */
export type FrameSides = { left: Blob; right: Blob }

/** One request for a product file; uploads, adjust and key are photo sheets'. */
export type SheetRequestBody = {
  order_number: string
  format: string
  uploads?: SheetUpload[]
  /** DNP photo frame: the left and right photos, replacing the order's. */
  sides?: FrameSides
  adjust?: SheetAdjust
  /** The photo to draw alone, for format "tile". */
  key?: string
}

/**
 * Asks the backend for one file of one product for one order. Uploaded photos,
 * when given, go as a multipart form: image_i with its orders in orders_i.
 */
export async function buildProductFile(
  brand: string,
  product: string,
  body: SheetRequestBody,
): Promise<BuildResult> {
  const res = await fetch(
    `/api/product-creation/${encodeURIComponent(brand)}/${encodeURIComponent(product)}`,
    { method: 'POST', ...requestBody(body) },
  )
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the file.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `${product}.${body.format}`
  return {
    blob: await res.blob(),
    filename,
    summary: parsePhotoSheetSummary(res.headers.get('X-Photo-Sheet')),
  }
}

/** Saves a blob through the browser's own download. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** The preview PNG drawn from a finished build's model. */
export function productBuildPreviewUrl(brand: string, id: string): string {
  return `/api/product-creation/${encodeURIComponent(brand)}/builds/${encodeURIComponent(id)}/preview`
}

/** Where one file of a multi-file build downloads from. */
export function productBuildPartUrl(brand: string, id: string, part: string): string {
  return `/api/product-creation/${encodeURIComponent(brand)}/builds/${encodeURIComponent(id)}/parts/${encodeURIComponent(part)}`
}

/** The request as JSON, or as a multipart form when photos are uploaded. */
export function requestBody(body: SheetRequestBody): RequestInit {
  const { uploads, sides, ...rest } = body
  if (sides) {
    // The order number is optional here: it only names the file.
    const form = new FormData()
    form.set('order_number', rest.order_number)
    form.set('format', rest.format)
    form.set('image_left', sides.left, 'left.jpg')
    form.set('image_right', sides.right, 'right.jpg')
    return { body: form }
  }
  if (!uploads || uploads.length === 0) {
    return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rest) }
  }
  const form = new FormData()
  form.set('order_numbers', rest.order_number)
  form.set('format', rest.format)
  if (rest.adjust) form.set('adjust', JSON.stringify(rest.adjust))
  if (rest.key) form.set('key', rest.key)
  uploads.forEach((u, i) => {
    form.set(`image_${i}`, u.blob, `upload-${i + 1}.jpg`)
    form.set(`orders_${i}`, u.orders)
  })
  return { body: form }
}
