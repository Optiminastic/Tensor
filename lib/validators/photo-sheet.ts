import { z } from 'zod'

/**
 * What Tensor-Core laid out on the custom photo sheets, sent back in the
 * X-Photo-Sheet header beside the file.
 *
 * `utilisation` is the share of each A4 page covered by photo, 0..1, sheet by
 * sheet. `skipped` names every order or photo left out, and why.
 */
export const PhotoSheetSummarySchema = z.object({
  sheets: z.number(),
  photos: z.number(),
  utilisation: z.number().array().nullable(),
  skipped: z.string().array().nullable(),
})

export type PhotoSheetSummary = z.infer<typeof PhotoSheetSummarySchema>

/** Reads the header, or null when it is missing or not the expected shape. */
export function parsePhotoSheetSummary(header: string | null): PhotoSheetSummary | null {
  if (!header) return null
  try {
    const parsed = PhotoSheetSummarySchema.safeParse(JSON.parse(header))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/** Where one photo's box lands on the preview picture, in its pixels. */
export const SheetBoxSchema = z.object({
  key: z.string(),
  label: z.string(),
  sheet: z.number(),
  left: z.number(),
  top: z.number(),
  width: z.number(),
  height: z.number(),
  rotated: z.boolean(),
  circle: z.boolean(),
})

export type SheetBox = z.infer<typeof SheetBoxSchema>

/** The preview picture's size and every photo box on it. */
export const SheetLayoutSchema = z.object({
  width: z.number(),
  height: z.number(),
  boxes: z.array(SheetBoxSchema),
})

export type SheetLayout = z.infer<typeof SheetLayoutSchema>
