import { type NextRequest, NextResponse } from 'next/server'

import { resolveBackendToken } from '@/lib/backend-token'
import { env } from '@/lib/env'

export const runtime = 'nodejs'

/** The products the page can build, by URL segment. Anything else is a 404. */
const PRODUCTS = new Set([
  'dnp-photo-frame',
  'secret-message-frame',
  'love-couple-frame',
  'memory-roll',
  'heart-vase',
  'name-stand',
  'night-lamp',
  'moon-lamp',
  'custom-photo',
  'photo-pack',
])

/**
 * How long the backend may take. Custom photo sheets download every photo of
 * several orders - dozens of full-size phone pictures - before laying out.
 */
function timeoutFor(product: string): number {
  return product === 'custom-photo' || product === 'photo-pack' ? 240_000 : 90_000
}

/**
 * Proxies a product build to Tensor-Core and streams the file back.
 *
 * A route handler rather than a server action because the answer is a file -
 * a PNG, a print PDF or a 3MF model - and a server action returns JSON. The token is
 * minted here and never reaches the browser; authorization is Tensor-Core's.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ brand: string; product: string }> },
): Promise<NextResponse> {
  const { brand, product } = await context.params
  if (!PRODUCTS.has(product)) {
    return NextResponse.json({ detail: 'Unknown product.' }, { status: 404 })
  }
  const { token, error } = await resolveBackendToken()
  if (!token) {
    return NextResponse.json(
      { detail: error ?? 'Your session has expired. Sign in again.' },
      { status: 401 },
    )
  }
  const forwarded = await forwardBody(request, product)

  let upstream: Response
  try {
    upstream = await fetch(
      `${env.TENSOR_CORE_URL}/brands/${encodeURIComponent(brand)}/product-creation/${product}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, ...forwarded.headers },
        body: forwarded.body,
        cache: 'no-store',
        // Photos are downloaded and a 300 dpi page or a 900k-triangle model built.
        signal: AbortSignal.timeout(timeoutFor(product)),
      },
    )
  } catch {
    return NextResponse.json({ detail: 'Could not reach Tensor-Core.' }, { status: 502 })
  }

  return relay(upstream)
}

/** The products whose manual form sends photo files. */
const TAKES_UPLOADS = new Set([
  'custom-photo',
  'dnp-photo-frame',
  'secret-message-frame',
  'love-couple-frame',
  'memory-roll',
  'heart-vase',
  'name-stand',
  'night-lamp',
  'moon-lamp',
])

/**
 * The request as Tensor-Core takes it: JSON, or - for the products that take
 * uploaded photos - the multipart form as sent (fetch sets its boundary).
 */
async function forwardBody(
  request: NextRequest,
  product: string,
): Promise<{ headers: Record<string, string>; body: BodyInit }> {
  const multipart = (request.headers.get('content-type') ?? '').startsWith('multipart/')
  if (multipart && TAKES_UPLOADS.has(product)) {
    return { headers: {}, body: await request.formData() }
  }
  const body: unknown = await request.json().catch(() => ({}))
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

/**
 * What a build was made from, sent beside the file for the page to show: the
 * custom photo sheets' contents and skips, the Secret Message Frame's Light and
 * message, the Love Couple Frame's phrase and names, the Memory Roll, the
 * Heart Vase, the photo pack's parts, and the photo, text and size of a lamp.
 */
const SUMMARY_HEADERS = [
  'X-Photo-Sheet',
  'X-Secret-Frame',
  'X-Love-Couple-Frame',
  'X-Memory-Roll',
  'X-Heart-Vase',
  'X-Photo-Pack',
  'X-Moon-Lamp',
]

/** Passes the built file through, or the backend's refusal as it was worded. */
async function relay(upstream: Response): Promise<NextResponse> {
  if (!upstream.ok) {
    const payload: unknown = await upstream
      .json()
      .catch(() => ({ detail: 'Could not build the file.' }))
    return NextResponse.json(payload, { status: upstream.status })
  }
  const headers = new Headers({
    'Content-Type': upstream.headers.get('Content-Type') ?? 'application/octet-stream',
    'Content-Disposition':
      upstream.headers.get('Content-Disposition') ?? 'attachment; filename="product.bin"',
  })
  for (const name of SUMMARY_HEADERS) {
    const value = upstream.headers.get(name)
    if (value) headers.set(name, value)
  }
  return new NextResponse(await upstream.arrayBuffer(), { status: 200, headers })
}
