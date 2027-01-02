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
])

/**
 * How long the backend may take. Custom photo sheets download every photo of
 * several orders - dozens of full-size phone pictures - before laying out.
 */
function timeoutFor(product: string): number {
  return product === 'custom-photo' ? 240_000 : 90_000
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
  // What the custom photo sheets hold and left out, for the page to show.
  const summary = upstream.headers.get('X-Photo-Sheet')
  if (summary) headers.set('X-Photo-Sheet', summary)
  // The Light, message and page count a Secret Message Frame was built with.
  const secret = upstream.headers.get('X-Secret-Frame')
  if (secret) headers.set('X-Secret-Frame', secret)
  // The phrase, names and photo quality a Love Couple Frame was built with.
  const couple = upstream.headers.get('X-Love-Couple-Frame')
  if (couple) headers.set('X-Love-Couple-Frame', couple)
  const roll = upstream.headers.get('X-Memory-Roll')
  if (roll) headers.set('X-Memory-Roll', roll)
  const vase = upstream.headers.get('X-Heart-Vase')
  if (vase) headers.set('X-Heart-Vase', vase)
  // The photo, text and size a lamp was built with.
  const lamp = upstream.headers.get('X-Moon-Lamp')
  if (lamp) headers.set('X-Moon-Lamp', lamp)
  return new NextResponse(await upstream.arrayBuffer(), { status: 200, headers })
}
