'use client'

import { useEffect, useState } from 'react'

import { CREATABLE_PRODUCTS, fetchManualProducts } from '@/lib/product-creation'
import { type ProductOption, productOptions } from '@/lib/registry-order-products'
import type { ManualProduct } from '@/lib/validators/manual-build'

/**
 * Product Creation's product list: the built-in products, and every product
 * the registry can make - so one added to the registry appears here with
 * nothing written for it. Until the registry answers, the built-in ones.
 */
export function useOrderProducts(brand: string): ProductOption[] {
  const [registry, setRegistry] = useState<ManualProduct[] | null>(null)
  useEffect(() => {
    let live = true
    void fetchManualProducts(brand).then(res => {
      if (live && !('error' in res)) setRegistry(res)
    })
    return () => {
      live = false
    }
  }, [brand])
  return productOptions(CREATABLE_PRODUCTS, registry)
}
