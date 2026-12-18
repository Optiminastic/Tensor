/**
 * Shrinking a photo in the browser before it is uploaded for a photo sheet.
 *
 * The largest sheet photo is about 106 mm, which needs roughly 1,250 px at
 * 300 dpi; a phone photo is 4,000 px and several MB. The upload passes through
 * the frontend's own route, whose host refuses bodies over about 4.5 MB, so
 * the photo is redrawn at 2,000 px on its long side - still well above print
 * resolution - and sent as a JPEG.
 *
 * A photo the browser cannot open - HEIC from an iPhone, which Chrome does not
 * read - is sent alone to Tensor-Core, which returns it as a JPEG of the same
 * size. One photo per request stays under the host's limit.
 */

const LONG_EDGE_PX = 2000
const JPEG_QUALITY = 0.9

/** The most the uploaded photos of one run may weigh together. */
export const MAX_UPLOAD_TOTAL_BYTES = 4_000_000

/** The largest photo that can be sent alone for conversion. */
const MAX_CONVERT_BYTES = 4_300_000

/** What the file pickers offer: the formats the browser or the server reads. */
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'

/**
 * The long edge for a DNP photo frame photo. Each photo fills 126 × 190 mm,
 * which is about 2,250 px at 300 dpi, so it is kept larger than a sheet photo;
 * two of them still fit under the upload limit.
 */
export const FRAME_LONG_EDGE_PX = 2400

/** A photo redrawn small enough to upload, or why it could not be read. */
export async function shrinkPhoto(
  file: File,
  longEdge: number = LONG_EDGE_PX,
): Promise<Blob | { error: string }> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return convertOnServer(file, longEdge)
  }
  const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return { error: 'This browser cannot prepare the photo.' }
  // White under any transparency: a JPEG has none, and black would print.
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
  )
  return blob ?? { error: `${file.name} could not be prepared for upload.` }
}

/** Has Tensor-Core turn a photo the browser cannot open into a JPEG. */
async function convertOnServer(file: File, longEdge: number): Promise<Blob | { error: string }> {
  if (file.size > MAX_CONVERT_BYTES) {
    return {
      error: `${file.name} is over 4 MB and this browser cannot open it; save it as a JPEG and choose that.`,
    }
  }
  const form = new FormData()
  form.set('image', file, file.name)
  form.set('long_edge', String(longEdge))
  let res: Response
  try {
    res = await fetch('/api/photo-convert', { method: 'POST', body: form, cache: 'no-store' })
  } catch {
    return { error: `${file.name} could not be sent for conversion. Try again.` }
  }
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    const why = payload.detail ?? 'it could not be converted'
    return { error: `${file.name}: ${why} (use JPEG, PNG, WebP or HEIC).` }
  }
  return res.blob()
}
