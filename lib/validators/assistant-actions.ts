import { z } from 'zod'

/**
 * What prepare_model_file (or prepare_custom_model_file) returned: the order it checked and, once someone
 * pressed Generate 3MF, the build it started (build_id).
 */
export const ModelFileProposalSchema = z.object({
  order_number: z.string(),
  brand: z.string().optional(),
  can_build: z.boolean(),
  reason: z.string().optional(),
  items: z.array(z.object({ name: z.string(), sku: z.string() })).optional(),
  build_id: z.string().optional(),
  /** Set by prepare_custom_model_file: the values the file is made from. */
  custom: z.boolean().optional(),
  values: z.record(z.string(), z.string()).optional(),
  changed: z.array(z.string()).optional(),
})
export type ModelFileProposal = z.infer<typeof ModelFileProposalSchema>

const BuildSchema = z.object({
  id: z.string(),
  status: z.enum(['queued', 'building', 'done', 'failed']),
  filename: z.string().optional(),
  error: z.string().optional(),
})

/** The answer to a Generate 3MF click. */
export const ConfirmActionSchema = z.object({ brand: z.string(), build: BuildSchema })
export type ConfirmAction = z.infer<typeof ConfirmActionSchema>
