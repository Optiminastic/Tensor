import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { JSX, ReactNode } from 'react'

import type { BrandOption } from '@/components/dashboard/brand-switcher'
import { defaultBrandFor, isAllBrands } from '@/components/dashboard/nav-config'
import { Sidebar } from '@/components/dashboard/sidebar'
import { interTight } from '@/components/landing/landing-font'
import { getSessionSafe } from '@/lib/auth'
import { can, currentAuthz } from '@/lib/authz'
import { resolveBackendToken } from '@/lib/backend-token'
import { listBrands } from '@/services/brands.service'

export const dynamic = 'force-dynamic'

interface DashboardLayoutProps {
  children: ReactNode
}

/**
 * The dashboard shell: a brand-aware workflow sidebar beside the page content.
 * Brands feed the switcher; the last-used brand (cookie) is the fallback active
 * brand on workspace pages. The session guard here is UX (mirrored by
 * middleware); real authorization is enforced by Tensor-Core.
 */
export default async function DashboardLayout({
  children,
}: DashboardLayoutProps): Promise<JSX.Element> {
  const requestHeaders = await headers()
  const session = await getSessionSafe(requestHeaders)
  if (!session) redirect('/login?callbackUrl=/dashboard')

  // The session's reused token (see resolveBackendToken), not a fresh mint: this
  // layout runs on every page change.
  const token = await resolveBackendToken()
  let brands: BrandOption[] = []
  if (token.token) {
    brands = await listBrands(token.token)
      .then(list => list.map(brand => ({ slug: brand.slug, name: brand.name })))
      .catch(() => [])
  }

  // The sidebar's active brand on workspace pages (Team/Settings) and the switcher
  // default. The brand being worked in (remembered) wins; otherwise the main store,
  // or "All brands" for a user without access to it.
  const lastBrand = (await cookies()).get('last_brand')?.value ?? null
  const fallbackBrand =
    lastBrand && (isAllBrands(lastBrand) || brands.some(brand => brand.slug === lastBrand))
      ? lastBrand
      : defaultBrandFor(brands)

  const authz = await currentAuthz()
  const canManageBrands = can(authz, 'brand:manage')

  return (
    // Column on a phone so the mobile top bar stacks above the page; row from
    // lg, where the rail and panel become real columns beside it.
    <div className={`${interTight.variable} font-landing flex min-h-dvh flex-col lg:flex-row`}>
      <Sidebar
        email={session.user.email}
        brands={brands}
        fallbackBrand={fallbackBrand}
        canManageBrands={canManageBrands}
        permissions={authz.permissions}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
