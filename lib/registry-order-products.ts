import type { CreatableProduct } from '@/lib/product-creation'
import type { ManualProduct } from '@/lib/validators/manual-build'

/** One choice in Product Creation's product list. */
export interface ProductOption {
  /** Unique within the list: a built-in product's value, or registry:CODE. */
  key: string
  product: CreatableProduct
  /** A registry product's code, sent as product_code with the order. */
  code?: string
}

/**
 * Registry products that already have their own entry in the list, built by
 * code of their own: listing them again would offer the same thing twice.
 */
const HAS_OWN_ENTRY = new Set(['T3DPS', 'COUPLES-DATE-PLANK', 'SMF', 'LCF', 'MR'])

/** A registry product as a choice: built from the order like any other. */
export function registryOption(p: ManualProduct): ProductOption {
  return {
    key: `registry:${p.code}`,
    code: p.code,
    product: {
      value: 'registry',
      label: `${p.name} (registry)`,
      hint: `Builds the order’s ${p.name} from its registry design file and field mapping: the values come from the order.`,
      download: { format: '3mf', label: 'Download file', background: true },
      buildFirst: true,
      check: `check the ${p.name} before printing.`,
    },
  }
}

/** The built-in products, then every registry product not already listed. */
export function productOptions(
  builtIn: readonly CreatableProduct[],
  registry: ManualProduct[] | null,
): ProductOption[] {
  const fixed = builtIn.map(p => ({ key: p.value, product: p }))
  const extra = (registry ?? [])
    .filter(p => !HAS_OWN_ENTRY.has(p.code.toUpperCase()))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(registryOption)
  return [...fixed, ...extra]
}

/** The request that builds an option's file from an order. */
export function optionBuildRequest(option: ProductOption, order: string): string | undefined {
  if (!option.code) return undefined
  return JSON.stringify({ order_number: order, format: '3mf', product_code: option.code })
}
