import { z } from 'zod'

/**
 * The photo pack, built by Tensor-Core: every photo print of one or more
 * orders in one PDF - the shared A4 photo sheets first, then each product
 * with its own print layout. The Assistant's /photo asks for it.
 */

/** What Tensor-Core put in the pack, from the X-Photo-Pack header. */
export const PhotoPackSummarySchema = z.object({
  orders: z.array(z.string()),
  pages: z.number(),
  parts: z.array(z.object({ order: z.string(), product: z.string(), pages: z.number() })),
  skipped: z.array(z.string()),
})

export type PhotoPackSummary = z.infer<typeof PhotoPackSummarySchema>

export type PhotoPackResult =
  | { blob: Blob; filename: string; summary: PhotoPackSummary | null }
  | { error: string }

function parseSummary(header: string | null): PhotoPackSummary | null {
  if (!header) return null
  try {
    const parsed = PhotoPackSummarySchema.safeParse(JSON.parse(header))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** Asks Tensor-Core for the one PDF of these orders' photo prints. */
export async function buildPhotoPack(
  brand: string,
  orderNumbers: readonly string[],
): Promise<PhotoPackResult> {
  const res = await fetch(`/api/product-creation/${encodeURIComponent(brand)}/photo-pack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order_numbers: orderNumbers.join(',') }),
  })
  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { detail?: string }
    return { error: payload.detail ?? 'Could not build the photo PDF.' }
  }
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? 'photo_prints.pdf'
  return {
    blob: await res.blob(),
    filename,
    summary: parseSummary(res.headers.get('X-Photo-Pack')),
  }
}
