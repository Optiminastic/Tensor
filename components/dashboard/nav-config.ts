import {
  Archive,
  Bot,
  Building2,
  Box,
  Boxes,
  CircleCheck,
  ClipboardList,
  Coins,
  Factory,
  FileSpreadsheet,
  ImagePlus,
  Gauge,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Library,
  type LucideIcon,
  MessageSquareText,
  PackageX,
  PackageCheck,
  PackageSearch,
  PencilLine,
  Plug,
  Printer,
  Receipt,
  Send,
  Settings,
  Sparkles,
  ShoppingBag,
  ShoppingCart,
  Store,
  SlidersHorizontal,
  Truck,
  Upload,
  Users,
  Warehouse,
} from 'lucide-react'

// The nav is a double sidebar: an icon rail of top-level areas, and a panel that
// shows the active area's sub-items. Primary areas are scoped to the active
// brand (their `segment` is appended to /dashboard/<brand>); workspace areas use
// absolute hrefs. `description` is the panel text for areas with no sub-items.

// `permission` gates visibility: a node is shown only when the user holds that
// permission key (a leaf with no permission inherits its section's visibility).
// This is UX only - the backend still enforces every permission - but it stops a
// role being shown areas whose data it cannot load (see the RBAC matrix in the
// project docs).
export interface NavLeaf {
  label: string
  href: string // brand-relative subpath, e.g. '/designs?view=upload'
  permission?: string
  // The row's icon. Required, not optional: a panel where some rows carry one
  // and some do not reads as broken rather than as a deliberate mix, and the
  // labels no longer line up.
  icon: LucideIcon
}

export interface PrimarySection {
  label: string
  icon: LucideIcon
  segment: string // '' for overview, 'designs', 'costing', ...
  // Where the rail's icon goes, brand-relative, when the area has no page of
  // its own at its root. Without it the icon lands on the root and waits for
  // a server redirect to reach the page it meant.
  landing?: string
  items?: NavLeaf[]
  description?: string
  permission?: string
}

export interface WorkspaceSection {
  label: string
  icon: LucideIcon
  href: string // absolute
  description?: string
  permission?: string
  // Sub-pages, with ABSOLUTE hrefs - unlike a PrimarySection's, which are
  // brand-relative. A workspace area has no brand in its path, so there is
  // nothing to prefix them with.
  items?: NavLeaf[]
  // A panel of its own instead of a list of pages: the Assistant lists its
  // chats where other areas list their pages.
  panel?: 'assistant'
}

// Static dashboard routes that must never be treated as a brand slug (Next
// resolves these before the dynamic [brand] segment).
export const RESERVED_SEGMENTS = ['users', 'settings', 'brands', 'projects', 'assistant']

// The sentinel brand slug for the global "all brands" view. It flows through the
// same /dashboard/[brand]/... routes as a real brand, but every data fetch reads
// it as "aggregate across every brand the user can access". No real brand may be
// named this (enforced by the backend reserved-slug list and the create-brand
// validator), so it can never collide with a genuine slug.
export const ALL_BRANDS = 'all'

/** Whether a brand route param / active slug is the global sentinel. */
export function isAllBrands(brand: string | null | undefined): boolean {
  return brand === ALL_BRANDS
}

// The brand the dashboard opens on: the workshop's main store. Used only when the
// signed-in user can see it; otherwise the "All brands" view is the default.
export const DEFAULT_BRAND = 'the-3d-printing-store-india'

/** DEFAULT_BRAND when the user can access it, else the "All brands" view. */
export function defaultBrandFor(brands: ReadonlyArray<{ slug: string }>): string {
  return brands.some(brand => brand.slug === DEFAULT_BRAND) ? DEFAULT_BRAND : ALL_BRANDS
}

export const PRIMARY_SECTIONS: PrimarySection[] = [
  {
    label: 'Overview',
    icon: LayoutDashboard,
    segment: '',
    description: 'This brand at a glance.',
  },
  {
    label: 'Designs',
    icon: Box,
    segment: 'designs',
    permission: 'design:read',
    items: [
      { label: 'All Designs', href: '/designs', icon: LayoutGrid },
      // Authoring the catalogue sits with the designs it points at: a product
      // links to a design file, and a component carries one of its own.
      // Production keeps the two tabs the floor reads.
      {
        label: 'Registry',
        href: '/designs/registry',
        icon: Library,
        permission: 'registry:read',
      },
      {
        label: 'Non-DNP',
        href: '/designs/non-dnp',
        icon: Boxes,
        // design:job_read, not design:read: this is the production queue's
        // designer half, and the permission says so.
        permission: 'design:job_read',
      },
      {
        label: 'Upload Design',
        href: '/designs?view=upload',
        icon: Upload,
        permission: 'design:create',
      },
      { label: 'Drafts', href: '/designs?view=drafts', icon: PencilLine },
      { label: 'Submitted', href: '/designs?view=submitted', icon: Send },
      { label: 'Approved', href: '/designs?view=approved', icon: CircleCheck },
      { label: 'Archived', href: '/designs?view=archived', icon: Archive },
    ],
  },
  {
    label: 'Costing',
    icon: Coins,
    segment: 'costing',
    permission: 'pricing:read',
    items: [
      { label: 'Cost Reports', href: '/costing', icon: Receipt },
      { label: 'Pricing Rules', href: '/costing?view=rules', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'Production',
    icon: Factory,
    segment: 'production',
    permission: 'production:read',
    items: [
      { label: 'Overview', href: '/production', icon: Gauge },
      { label: 'Orders', href: '/production/orders', icon: ShoppingCart, permission: 'order:read' },
      { label: 'Production Jobs', href: '/production/jobs', icon: ClipboardList },
      {
        label: 'Batch Management',
        href: '/production/batches',
        icon: Layers,
        permission: 'batch:read',
      },
      {
        label: 'Machine Management',
        href: '/production/machines',
        icon: Printer,
        permission: 'machine:read',
      },
      // Assembly, finishing, QC and packaging are tabs on one page now, so no
      // single station permission fits - it inherits the section's
      // production:read, which every station role holds. Each tab's actions
      // are still gated by the backend (assembly:submit / finishing:submit /
      // qc:submit / packaging:submit).
      { label: 'Packaging', href: '/production/packaging', icon: PackageCheck },
      {
        label: 'Inventory',
        href: '/production/inventory',
        icon: Warehouse,
        permission: 'filament:read',
      },
      // Directly below Inventory, where the shop asked for it. bulk_order:read
      // is held by ADMIN and, since 2026-11-13, DESIGNER (every Production
      // action an admin has); every other role still does not see this leaf.
      {
        label: 'Bulk Orders',
        href: '/production/bulk-orders',
        icon: FileSpreadsheet,
        permission: 'bulk_order:read',
      },
      // Print files made from one order: the DNP photo frame and the moon night lamp.
      {
        label: 'Product Creation',
        href: '/production/product-creation',
        icon: ImagePlus,
        permission: 'production:read',
      },
      // Below Inventory on purpose: the Registry is what Inventory is ABOUT.
      // Inventory says how many LED strips are on the shelf; the Registry says
      // which products need them, and what one costs.
      // registry:read, not config:read. An Operator needs this page - which
      // file a SKU prints from is what running a bed requires - while
      // config:read also opens cost assumptions, which that role never sees.
      //
      // Only the two tabs the floor reads: the design files and the slicer
      // settings. Products and components are authored under Designs.
      {
        label: 'Slicing settings',
        href: '/production/slicing-settings',
        icon: Library,
        permission: 'registry:read',
      },
    ],
  },
  {
    label: 'Agent',
    icon: Bot,
    segment: 'agent',
    landing: '/agent/abandoned-checkout',
    // order:read, not a permission of its own. Everything under here is about
    // real customers and their baskets - the same data the Orders page shows,
    // reached a different way - so the roles that may see orders are exactly
    // the roles that may see this.
    permission: 'order:read',
    items: [
      // The calls and messages about a checkout live in its drawer, not on a
      // Logs page of their own: the question is always "what did we do about
      // THIS cart", and a separate log made it two places to look.
      // Above the list: what the agent achieved and cost, before the carts one
      // by one.
      { label: 'Overview', href: '/agent/overview', icon: LayoutDashboard },
      { label: 'Abandoned Checkout', href: '/agent/abandoned-checkout', icon: ShoppingBag },
      // A permission of its own: a damage report carries a customer's
      // photographs and their number, which is narrower than seeing the
      // orders list.
      {
        label: 'Damaged Products',
        href: '/agent/damaged-products',
        icon: PackageX,
        permission: 'whatsapp:read',
      },
      // The words the bot says. Same gate: whoever may read customer chats
      // may read what the shop replies with.
      {
        label: 'Bot Messages',
        href: '/agent/bot-messages',
        icon: MessageSquareText,
        permission: 'whatsapp:read',
      },
    ],
  },
  {
    label: 'Shipping',
    icon: Truck,
    segment: 'shipping',
    // order:read, for the same reason the Orders page uses it: a parcel is an
    // order in a box, and the row carries the customer's name, address and
    // phone number. The roles that may see orders are exactly the roles that
    // would ring somebody about a delivery that failed.
    permission: 'order:read',
    items: [
      { label: 'Deliveries', href: '/shipping/deliveries', icon: PackageSearch },
      // Under Deliveries, because it is the subset of it that is somebody's
      // work: Deliveries answers "where is everything", NDR answers "what is
      // stuck and whose move is it".
      { label: 'NDR', href: '/shipping/ndr', icon: PackageX },
    ],
  },
]

export const WORKSPACE_SECTIONS: WorkspaceSection[] = [
  // No permission: every role may ask. What each question may LOOK UP is
  // gated in Tensor-Core per lookup, by the permission of the page it reads.
  {
    label: 'Assistant',
    icon: Sparkles,
    href: '/dashboard/assistant',
    description: 'Ask Tensor about orders, jobs, batches and calls.',
    panel: 'assistant',
  },
  {
    label: 'Team',
    icon: Users,
    href: '/dashboard/users',
    permission: 'user:read',
    description: 'Invite teammates and manage roles.',
  },
  {
    label: 'Settings',
    icon: Settings,
    href: '/dashboard/settings',
    // brand:manage, because that is what this page does: it deletes brands,
    // edits a brand's ladder and CP thresholds, and connects its store. It was
    // ungated, so every role saw a Settings area offering to delete a brand -
    // the backend refused the delete, but only after somebody pressed it.
    //
    // Not brand:read: every role holds that now (it is how they list the brands
    // they may work in), so it would gate nothing.
    permission: 'brand:manage',
    description: 'Workspace, brand and integrations.',
    // Pages, not tabs. Three tabs inside one route meant the left panel showed
    // a sentence where every other area shows its pages, so Settings was the
    // one place the sidebar could not tell you what was in it - and no tab had
    // a URL you could send anybody.
    items: [
      { label: 'Workspace', href: '/dashboard/settings', icon: Building2 },
      { label: 'Brand', href: '/dashboard/settings/brand', icon: Store },
      { label: 'Integrations', href: '/dashboard/settings/integrations', icon: Plug },
      // accounts:manage, which ADMIN alone holds. Separable from the area's
      // own brand:manage gate on purpose: the recipient list is an outbound
      // channel for every sale the shop has made, and that is a narrower
      // thing to hand out than the workspace.
      {
        label: 'Accounts report',
        href: '/dashboard/settings/accounts-report',
        icon: FileSpreadsheet,
        permission: 'accounts:manage',
      },
    ],
  },
]

/** Whether a nav node is visible: no permission means always, else held. */
export function navVisible(permissions: string[], permission?: string): boolean {
  return !permission || permissions.includes(permission)
}

/** The primary sections the given permissions may see. */
export function visiblePrimarySections(permissions: string[]): PrimarySection[] {
  return PRIMARY_SECTIONS.filter(section => navVisible(permissions, section.permission))
}

/** The workspace sections the given permissions may see. */
export function visibleWorkspaceSections(permissions: string[]): WorkspaceSection[] {
  return WORKSPACE_SECTIONS.filter(section => navVisible(permissions, section.permission))
}

/** The visible sub-items of a section for the given permissions. */
export function visibleItems(permissions: string[], items?: NavLeaf[]): NavLeaf[] {
  return (items ?? []).filter(item => navVisible(permissions, item.permission))
}

/** Splits a nav href into its path and optional `view` query for active matching. */
export function parseNavHref(href: string): { path: string; view: string | null } {
  const [path, query] = href.split('?')
  const view = query ? new URLSearchParams(query).get('view') : null
  return { path, view }
}

/**
 * The nav leaf href that should read as active for the current pathname, or
 * null if none match. Two leaf shapes coexist:
 * - query-based (e.g. `/designs?view=upload`): active only on an exact path +
 *   matching `?view=` query.
 * - path-based (e.g. `/production/jobs`): active on that path OR anything
 *   nested under it (e.g. `/production/jobs/<id>`, a job's detail page).
 *
 * Path-based leaves can nest inside one another (`/production` is a prefix of
 * `/production/jobs`), so among every leaf that matches, the one with the
 * longest path wins - the most specific route stays highlighted instead of
 * its parent.
 */
export function resolveActiveHref(
  pathname: string,
  currentView: string | null,
  hrefs: string[],
): string | null {
  let best: string | null = null
  let bestScore = -1
  for (const href of hrefs) {
    const { path, view } = parseNavHref(href)
    const matches =
      view !== null
        ? pathname === path && currentView === view
        : pathname === path || pathname.startsWith(`${path}/`)
    // Longer paths win; on the same path, an item whose view also matched beats
    // the plain one, or "All Designs" would shadow "Submitted" on ?view=submitted.
    const score = path.length * 2 + (view !== null ? 1 : 0)
    if (matches && score > bestScore) {
      best = href
      bestScore = score
    }
  }
  return best
}

/** The active brand slug from a dashboard pathname, or null on a workspace/root route. */
export function brandFromPathname(pathname: string): string | null {
  const segments = pathname.split('/').filter(Boolean) // ['dashboard', '<seg>', ...]
  if (segments[0] !== 'dashboard') return null
  const seg = segments[1]
  if (!seg || RESERVED_SEGMENTS.includes(seg)) return null
  return seg
}

/**
 * The brand-relative segment for the primary area in the URL ('' = overview), or
 * null when the route is workspace-level (Team/Settings) or the bare root.
 */
/** The URL a primary area's rail icon opens. */
export function sectionHref(section: PrimarySection, base: string): string {
  if (section.landing) return `${base}${section.landing}`
  return section.segment ? `${base}/${section.segment}` : base
}

export function primarySegment(pathname: string): string | null {
  const segments = pathname.split('/').filter(Boolean)
  if (segments[0] !== 'dashboard') return null
  if (!segments[1] || RESERVED_SEGMENTS.includes(segments[1])) return null
  return segments[2] ?? ''
}
