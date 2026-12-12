import { cookies } from 'next/headers'

import { DEFAULT_BRAND } from '@/components/dashboard/nav-config'
import { proxyAssistant } from '@/lib/assistant-proxy'

export const runtime = 'nodejs'

/** The signed-in person's chats. */
export async function GET(): Promise<Response> {
  return proxyAssistant({ path: '/assistant/conversations', method: 'GET' })
}

/**
 * Starts a chat in the brand the person was last working in - the brand a
 * question like "this week's calls" means. Read from the cookie here rather
 * than taken from the client: it only picks a default, and the backend still
 * decides what each lookup may see.
 */
export async function POST(): Promise<Response> {
  const brand = (await cookies()).get('last_brand')?.value || DEFAULT_BRAND
  return proxyAssistant({
    path: '/assistant/conversations',
    method: 'POST',
    body: { brand_slug: brand },
  })
}
