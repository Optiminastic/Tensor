'use client'

import { useEffect, useState } from 'react'

import { fetchManualProducts } from '@/lib/product-creation'
import type { ManualProduct } from '@/lib/validators/manual-build'

type ManualVariant = ManualProduct['variants'][number]

export interface ManualProductsState {
  /** Whether the values are typed in rather than read from an order. */
  enabled: boolean
  setEnabled: (on: boolean) => void
  /** The registry products with a field mapping; null until loaded. */
  products: ManualProduct[] | null
  error: string | null
  code: string | null
  product: ManualProduct | null
  variant: ManualVariant | null
  chooseProduct: (code: string) => void
  chooseVariant: (sku: string) => void
}

/**
 * Product Creation's "Add variable values manually": the registry products
 * it can make, loaded the first time the box is ticked, and which product and
 * SKU are chosen. A product with one SKU has it chosen for you.
 */
export function useManualProducts(brand: string): ManualProductsState {
  const [enabled, setEnabled] = useState(false)
  const [products, setProducts] = useState<ManualProduct[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [code, setCode] = useState<string | null>(null)
  const [sku, setSku] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled || products !== null) return
    let live = true
    void fetchManualProducts(brand).then(res => {
      if (!live) return
      if ('error' in res) setError(res.error)
      else setProducts(res)
    })
    return () => {
      live = false
    }
  }, [brand, enabled, products])

  const product = products?.find(p => p.code === code) ?? null
  const variant = product?.variants.find(v => v.sku === sku) ?? null

  function chooseProduct(next: string): void {
    setCode(next)
    const only = products?.find(p => p.code === next)?.variants
    setSku(only?.length === 1 ? (only[0]?.sku ?? null) : null)
  }

  return {
    enabled,
    setEnabled,
    products,
    error,
    code,
    product,
    variant,
    chooseProduct,
    chooseVariant: setSku,
  }
}
