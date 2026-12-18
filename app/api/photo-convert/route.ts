import { type NextRequest, NextResponse } from 'next/server'

import { resolveBackendToken } from '@/lib/backend-token'
import { env } from '@/lib/env'

export const runtime = 'nodejs'

/**
 * Converts one photo the browser cannot open itself (HEIC from an iPhone) into
 * a JPEG, through Tensor-Core. One photo per request keeps the body under this
 * host's upload limit, which two full-size HEICs together would pass.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return NextResponse.json(
      { detail: error ?? 'Your session has expired. Sign in again.' },
      { status: 401 },
    )
  }
  let upstream: Response
  try {
    upstream = await fetch(`${env.TENSOR_CORE_URL}/product-creation/convert-photo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: await request.formData(),
      cache: 'no-store',
      signal: AbortSignal.timeout(60_000),
    })
  } catch {
    return NextResponse.json({ detail: 'Could not reach Tensor-Core.' }, { status: 502 })
  }
  if (!upstream.ok) {
    const payload: unknown = await upstream
      .json()
      .catch(() => ({ detail: 'Could not convert the photo.' }))
    return NextResponse.json(payload, { status: upstream.status })
  }
  return new NextResponse(await upstream.arrayBuffer(), {
    status: 200,
    headers: { 'Content-Type': 'image/jpeg' },
  })
}
