'use client'

import { useEffect, useState, type JSX, type KeyboardEvent } from 'react'

import {
  editForKey,
  NO_EDIT,
  type PhotoEdit,
  PhotoTileControls,
} from '@/components/production/photo-tile-controls'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { fetchSheetLayout } from '@/lib/photo-sheet-edit'
import type { SheetAdjust, SheetUpload } from '@/lib/product-creation'
import { cn } from '@/lib/utils'
import type { SheetBox, SheetLayout } from '@/lib/validators/photo-sheet'

interface PhotoSheetEditorProps {
  brand: string
  request: { order_number: string; uploads: SheetUpload[] }
  previewUrl: string
  /** The edits already applied; the editor starts from them. */
  adjust: SheetAdjust
  applying: boolean
  onApply: (adjust: SheetAdjust) => void
  onClose: () => void
}

/**
 * Moving photos inside their boxes before the sheet is printed: click a box on
 * the sheet, then move or zoom that photo. Apply redraws the sheet with every
 * edit, and the PNG and PDF downloads use them.
 */
export function PhotoSheetEditor({
  brand,
  request,
  previewUrl,
  adjust,
  applying,
  onApply,
  onClose,
}: PhotoSheetEditorProps): JSX.Element {
  const [draft, setDraft] = useState<SheetAdjust>(adjust)
  const layout = useSheetLayout(brand, request)
  const [selected, setSelected] = useState<string | null>(null)
  const box =
    layout && !('error' in layout) ? layout.boxes.find(b => b.key === selected) : undefined

  function change(key: string, edit: PhotoEdit): void {
    setDraft(d => ({ ...d, [key]: edit }))
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>): void {
    if (!box) return
    const next = editForKey(e.key, draft[box.key] ?? NO_EDIT)
    if (!next) return
    e.preventDefault()
    change(box.key, next)
  }

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-6xl" onKeyDown={onKeyDown}>
        <DialogHeader>
          <DialogTitle>Edit photos</DialogTitle>
          <DialogDescription>
            Click a photo on the sheet, then move or zoom it inside its box.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <SheetOverview
            previewUrl={previewUrl}
            layout={layout}
            selected={selected}
            edited={draft}
            onSelect={setSelected}
          />
          {box ? (
            <PhotoTileControls
              brand={brand}
              request={request}
              adjust={draft}
              box={box}
              onChange={edit => change(box.key, edit)}
            />
          ) : (
            <p className="text-muted-foreground self-center text-sm">
              Choose a photo on the sheet to adjust it.
            </p>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" onClick={() => onApply(draft)} disabled={applying}>
            {applying ? 'Applying…' : 'Apply changes'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface SheetOverviewProps {
  previewUrl: string
  layout: SheetLayout | { error: string } | null
  selected: string | null
  edited: SheetAdjust
  onSelect: (key: string) => void
}

/** The sheet preview with every photo box clickable. */
function SheetOverview({
  previewUrl,
  layout,
  selected,
  edited,
  onSelect,
}: SheetOverviewProps): JSX.Element {
  if (layout && 'error' in layout) {
    return (
      <p role="alert" className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm">
        {layout.error}
      </p>
    )
  }
  return (
    <div className="relative self-start">
      {/* The sheet as last built; a blob URL next/image cannot optimise. */}
      {}
      <img
        src={previewUrl}
        alt="The photo sheet"
        className="border-border w-full rounded-md border"
      />
      {layout ? (
        layout.boxes.map(b => (
          <BoxButton
            key={b.key}
            box={b}
            layout={layout}
            selected={b.key === selected}
            edited={isEdited(edited[b.key])}
            onSelect={() => onSelect(b.key)}
          />
        ))
      ) : (
        <p className="text-muted-foreground mt-2 text-sm">Finding the photos on the sheet…</p>
      )}
    </div>
  )
}

interface BoxButtonProps {
  box: SheetBox
  layout: SheetLayout
  selected: boolean
  edited: boolean
  onSelect: () => void
}

function BoxButton({ box, layout, selected, edited, onSelect }: BoxButtonProps): JSX.Element {
  const pct = (v: number, of: number): string => `${(v / of) * 100}%`
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Edit photo ${box.label}`}
      aria-pressed={selected}
      className={cn(
        'absolute rounded-sm transition-shadow focus-visible:outline-none',
        'hover:ring-foreground/60 focus-visible:ring-foreground hover:ring-2 focus-visible:ring-2',
        selected && 'ring-foreground ring-[3px]',
      )}
      // Each box sits where Tensor-Core drew it: a position no class can name.
      style={{
        left: pct(box.left, layout.width),
        top: pct(box.top, layout.height),
        width: pct(box.width, layout.width),
        height: pct(box.height, layout.height),
      }}
    >
      {edited ? (
        <span className="bg-landing-lime border-landing-ink absolute top-1 right-1 size-2.5 rounded-full border" />
      ) : null}
    </button>
  )
}

function isEdited(e: PhotoEdit | undefined): boolean {
  return !!e && (e.x !== 0 || e.y !== 0 || e.zoom !== 1)
}

/** Where the photo boxes are on the preview, fetched once per editor. */
function useSheetLayout(
  brand: string,
  request: { order_number: string; uploads: SheetUpload[] },
): SheetLayout | { error: string } | null {
  const [layout, setLayout] = useState<SheetLayout | { error: string } | null>(null)
  useEffect(() => {
    let live = true
    void fetchSheetLayout(brand, request).then(res => {
      if (live) setLayout(res)
    })
    return () => {
      live = false
    }
    // The request is fixed for the editor's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand])
  return layout
}
