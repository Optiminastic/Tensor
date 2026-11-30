import { type NextRequest, NextResponse } from 'next/server'

import { resolveBackendToken } from '@/lib/backend-token'
import { env } from '@/lib/env'

export const runtime = 'nodejs'

/**
 * What Product Creation can make from typed values: with no `sku`, every
 * registry product that has a field mapping; with one, the inputs that SKU
 * takes. Both are read from the registry by Tensor-Core.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ brand: string }> },
): Promise<NextResponse> {
  const { brand } = await context.params
  const sku = request.nextUrl.searchParams.get('sku')?.trim() ?? ''
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return NextResponse.json(
      { detail: error ?? 'Your session has expired. Sign in again.' },
      { status: 401 },
    )
  }
  const path = sku ? `manual/fields?sku=${encodeURIComponent(sku)}` : 'manual/products'
  try {
    const upstream = await fetch(
      `${env.TENSOR_CORE_URL}/brands/${encodeURIComponent(brand)}/product-creation/${path}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(30_000),
      },
    )
    const payload: unknown = await upstream
      .json()
      .catch(() => ({ detail: 'Could not read the registry.' }))
    return NextResponse.json(payload, { status: upstream.status })
  } catch {
    return NextResponse.json({ detail: 'Could not reach Tensor-Core.' }, { status: 502 })
  }
}
