import type { UIMessage } from 'ai'
import { z } from 'zod'

/** One Tensor Assistant conversation in the list. */
export const AssistantConversationSchema = z.object({
  id: z.string(),
  brand_slug: z.string(),
  title: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
})
export type AssistantConversation = z.infer<typeof AssistantConversationSchema>

export const AssistantConversationListSchema = z.object({
  items: z.array(AssistantConversationSchema),
})

// The messages are already in the AI SDK's UIMessage shape (Tensor-Core's
// assistant.UIMessages), so they are checked for the outline only and handed
// to the chat hook as they are.
const UIMessageSchema = z
  .object({
    id: z.string(),
    role: z.enum(['user', 'assistant', 'system']),
    parts: z.array(z.object({ type: z.string() }).passthrough()),
  })
  .passthrough()

export const AssistantConversationDetailSchema = z.object({
  conversation: AssistantConversationSchema,
  messages: z.array(UIMessageSchema),
})

export interface AssistantConversationDetail {
  conversation: AssistantConversation
  messages: UIMessage[]
}
