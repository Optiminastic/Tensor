'use client'

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useState, type JSX } from 'react'

import { Button } from '@/components/ui/button'
import {
  fetchSheetTile,
  MAX_ZOOM,
  MIN_ZOOM,
  MOVE_STEP,
  within,
  ZOOM_STEP,
} from '@/lib/photo-sheet-edit'
import type { SheetAdjust, SheetUpload } from '@/lib/product-creation'
import type { SheetBox } from '@/lib/validators/photo-sheet'

/** One photo's edit: where the picture sits in its box, and its zoom. */
export type PhotoEdit = { x: number; y: number; zoom: number }

export const NO_EDIT: PhotoEdit = { x: 0, y: 0, zoom: 1 }

/** The edit an arrow, zoom or reset key makes, or null for any other key. */
export function editForKey(key: string, e: PhotoEdit): PhotoEdit | null {
  switch (key) {
    case 'ArrowLeft':
      return { ...e, x: within(e.x - MOVE_STEP, -1, 1) }
    case 'ArrowRight':
      return { ...e, x: within(e.x + MOVE_STEP, -1, 1) }
    case 'ArrowUp':
      return { ...e, y: within(e.y - MOVE_STEP, -1, 1) }
    case 'ArrowDown':
      return { ...e, y: within(e.y + MOVE_STEP, -1, 1) }
    case '+':
    case '=':
      return { ...e, zoom: within(e.zoom + ZOOM_STEP, MIN_ZOOM, MAX_ZOOM) }
    case '-':
      return { ...e, zoom: within(e.zoom - ZOOM_STEP, MIN_ZOOM, MAX_ZOOM) }
    default:
      return null
  }
}

interface PhotoTileControlsProps {
  brand: string
  request: { order_number: string; uploads: SheetUpload[] }
  /** Every photo's edit so far: the tile is drawn with all of them. */
  adjust: SheetAdjust
  box: SheetBox
  onChange: (edit: PhotoEdit) => void
}

/**
 * The chosen photo large, as it prints in its box, with the arrows that move
 * it and the zoom that makes room to move it. Each change redraws the photo
 * on Tensor-Core a moment after the last press.
 */
export function PhotoTileControls({
  brand,
  request,
  adjust,
  box,
  onChange,
}: PhotoTileControlsProps): JSX.Element {
  const edit = adjust[box.key] ?? NO_EDIT
  const tile = useTile({ brand, request, adjust, photoKey: box.key })
  const press = (key: string): void => {
    const next = editForKey(key, edit)
    if (next) onChange(next)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-surface-muted flex min-h-64 items-center justify-center rounded-2xl p-4">
        {tile.url ? (
          // A blob URL drawn by Tensor-Core; next/image cannot optimise it.

          <img
            src={tile.url}
            alt={`Photo ${box.label} as it will print`}
            className="border-border max-h-[45vh] w-auto border object-contain"
          />
        ) : (
          <p className="text-muted-foreground text-sm">{tile.error ?? 'Drawing the photo…'}</p>
        )}
      </div>
      {tile.error && tile.url ? (
        <p role="alert" className="text-danger text-sm">
          {tile.error}
        </p>
      ) : null}
      <p className="text-muted-foreground text-sm">
        {box.label}
        {box.rotated ? ' — turned on the sheet, shown here upright.' : ''}
        {tile.drawing ? ' Drawing…' : ''}
      </p>
      <div className="flex flex-wrap items-center gap-6">
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="Move the photo">
          <span />
          <ArrowButton label="Move up" onClick={() => press('ArrowUp')} icon={ArrowUp} />
          <span />
          <ArrowButton label="Move left" onClick={() => press('ArrowLeft')} icon={ArrowLeft} />
          <ArrowButton
            label="Centre"
            onClick={() => onChange({ ...edit, x: 0, y: 0 })}
            icon={RotateCcw}
          />
          <ArrowButton label="Move right" onClick={() => press('ArrowRight')} icon={ArrowRight} />
          <span />
          <ArrowButton label="Move down" onClick={() => press('ArrowDown')} icon={ArrowDown} />
          <span />
        </div>
        <div className="flex items-center gap-2" role="group" aria-label="Zoom">
          <ArrowButton label="Zoom out" onClick={() => press('-')} icon={ZoomOut} />
          <span className="w-14 text-center font-mono text-sm tabular-nums">
            {Math.round(edit.zoom * 100)}%
          </span>
          <ArrowButton label="Zoom in" onClick={() => press('+')} icon={ZoomIn} />
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={() => onChange(NO_EDIT)}>
          Reset this photo
        </Button>
      </div>
      <p className="text-muted-foreground text-xs">
        Arrow keys move the photo, + and − zoom. A photo already the shape of its box only moves
        once it is zoomed in.
      </p>
    </div>
  )
}

interface ArrowButtonProps {
  label: string
  onClick: () => void
  icon: typeof ArrowUp
}

function ArrowButton({ label, onClick, icon: Icon }: ArrowButtonProps): JSX.Element {
  return (
    <Button type="button" variant="secondary" size="icon" onClick={onClick} aria-label={label}>
      <Icon className="size-4" aria-hidden />
    </Button>
  )
}

interface TileState {
  url: string | null
  error: string | null
  drawing: boolean
}

interface UseTileOptions {
  brand: string
  request: { order_number: string; uploads: SheetUpload[] }
  adjust: SheetAdjust
  photoKey: string
}

/** The photo drawn with its edits, redrawn 250 ms after the last change. */
function useTile({ brand, request, adjust, photoKey }: UseTileOptions): TileState {
  const [state, setState] = useState<TileState>({ url: null, error: null, drawing: true })
  const signature = JSON.stringify(adjust[photoKey] ?? NO_EDIT)

  useEffect(() => {
    const controller = new AbortController()
    setState(s => ({ ...s, drawing: true }))
    const timer = setTimeout(() => {
      void fetchSheetTile(brand, { ...request, adjust, key: photoKey }, controller.signal)
        .then(res => {
          if ('error' in res) {
            setState(s => ({ ...s, error: res.error, drawing: false }))
            return
          }
          const url = URL.createObjectURL(res)
          setState(s => {
            if (s.url) URL.revokeObjectURL(s.url)
            return { url, error: null, drawing: false }
          })
        })
        .catch(() => undefined)
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
    // Redrawn when this photo or its own edit changes; another photo's edit
    // does not change how this one prints.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand, photoKey, signature])

  return state
}
