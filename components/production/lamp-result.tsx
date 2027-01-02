'use client'

import { Box, Download } from 'lucide-react'
import type { JSX } from 'react'

import { BackgroundBuildButton } from '@/components/production/background-build-button'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { type LampBuilt, manualMoonBuildRequest } from '@/lib/moon-lamp'
import type { CreatableProduct } from '@/lib/product-creation'

interface LampResultProps {
  brand: string
  product: CreatableProduct
  built: LampBuilt
  downloading: boolean
  onDownloadNight: () => void
}

/** The lit, unrolled moon, with the PNG and the 3MF beside it. */
export function LampResult({
  brand,
  product,
  built,
  downloading,
  onDownloadNight,
}: LampResultProps): JSX.Element {
  const { summary, request } = built
  const order = summary?.order ?? request.orderNumber.trim()
  const moonRequest =
    request.manual && summary ? manualMoonBuildRequest(request.orderNumber, summary) : undefined
  return (
    <Card className="flex w-full flex-col gap-4 p-4">
      <p className="text-sm">
        <span className="font-mono">{order}</span>
        {summary?.size ? (
          <>
            , <span className="font-mono">{summary.size}</span> inch
          </>
        ) : null}
        {summary
          ? ` — text “${summary.text || 'none'}”, ${summary.has_photo ? 'photo' : 'no photo'}`
          : null}
        {' — '}
        {product.check}
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={built.url} download={built.filename} className="contents">
          <Button type="button" variant="secondary">
            <Download className="size-4" aria-hidden /> Download PNG
          </Button>
        </a>
        {product.download.background ? (
          <BackgroundBuildButton
            key={moonRequest ?? order}
            brand={brand}
            product={product.value}
            order={request.orderNumber.trim()}
            label={product.download.label}
            request={moonRequest}
          />
        ) : (
          <Button type="button" onClick={onDownloadNight} disabled={downloading}>
            <Box className="size-4" aria-hidden />
            {downloading ? 'Building…' : product.download.label}
          </Button>
        )}
      </div>
      {/* A blob URL from the backend, not a static asset next/image can optimise. */}
      <img
        src={built.url}
        alt={`${product.label} for ${order}`}
        className="border-border w-full rounded-md border"
      />
    </Card>
  )
}
