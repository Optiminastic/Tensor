'use client'

import { ImageUp, Plus, X } from 'lucide-react'
import { useId, type JSX } from 'react'

import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { shrinkPhoto } from '@/lib/photo-upload'

/** One uploaded photo and the orders it belongs to. */
export interface CustomPhoto {
  id: string
  /** The photo as it will be uploaded, already shrunk; null until chosen. */
  blob: Blob | null
  name: string
  /** An object URL of `blob`, for the thumbnail. */
  preview: string | null
  orders: string
  /** Why the chosen file could not be used. */
  problem: string | null
}

interface CustomPhotoUploadsProps {
  rows: CustomPhoto[]
  onChange: (rows: CustomPhoto[]) => void
}

/** A new, empty row. */
export function emptyCustomPhoto(): CustomPhoto {
  return { id: crypto.randomUUID(), blob: null, name: '', preview: null, orders: '', problem: null }
}

/**
 * The photos to print instead of the customers' own: each row is one photo and
 * the order or orders it is for. For those orders the uploaded photos replace
 * the order's photos, at the size its product takes.
 */
export function CustomPhotoUploads({ rows, onChange }: CustomPhotoUploadsProps): JSX.Element {
  function update(id: string, patch: Partial<CustomPhoto>): void {
    onChange(rows.map(r => (r.id === id ? { ...r, ...patch } : r)))
  }

  function remove(row: CustomPhoto): void {
    if (row.preview) URL.revokeObjectURL(row.preview)
    const rest = rows.filter(r => r.id !== row.id)
    onChange(rest.length > 0 ? rest : [emptyCustomPhoto()])
  }

  async function choose(row: CustomPhoto, file: File | undefined): Promise<void> {
    if (row.preview) URL.revokeObjectURL(row.preview)
    if (!file) {
      update(row.id, { blob: null, name: '', preview: null, problem: null })
      return
    }
    const shrunk = await shrinkPhoto(file)
    if ('error' in shrunk) {
      update(row.id, { blob: null, name: file.name, preview: null, problem: shrunk.error })
      return
    }
    const preview = URL.createObjectURL(shrunk)
    update(row.id, { blob: shrunk, name: file.name, preview, problem: null })
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <PhotoRow
          key={row.id}
          index={i}
          row={row}
          onChoose={file => void choose(row, file)}
          onOrders={orders => update(row.id, { orders })}
          onRemove={() => remove(row)}
        />
      ))}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={() => onChange([...rows, emptyCustomPhoto()])}
      >
        <Plus className="size-4" aria-hidden />
        Add another image
      </Button>
    </div>
  )
}

interface PhotoRowProps {
  index: number
  row: CustomPhoto
  onChoose: (file: File | undefined) => void
  onOrders: (orders: string) => void
  onRemove: () => void
}

function PhotoRow({ index, row, onChoose, onOrders, onRemove }: PhotoRowProps): JSX.Element {
  const id = useId()
  return (
    <fieldset className="border-border flex flex-col gap-3 rounded-2xl border p-4">
      <div className="flex items-center justify-between">
        <legend className="text-sm font-medium">Image {index + 1}</legend>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label={`Remove image ${index + 1}`}
        >
          <X className="size-4" aria-hidden />
        </Button>
      </div>
      <div className="flex items-center gap-3">
        {row.preview ? (
          // An object URL of the photo just chosen; next/image cannot optimise it.

          <img
            src={row.preview}
            alt={`Image ${index + 1}: ${row.name}`}
            className="border-border size-16 shrink-0 rounded-xl border object-cover"
          />
        ) : (
          <div className="bg-surface-muted text-muted-foreground flex size-16 shrink-0 items-center justify-center rounded-xl">
            <ImageUp className="size-5" aria-hidden />
          </div>
        )}
        <Input
          id={`${id}-file`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={`Image ${index + 1} file`}
          onChange={e => onChoose(e.target.files?.[0])}
          className="text-sm"
        />
      </div>
      {row.problem ? (
        <p role="alert" className="text-danger text-sm">
          {row.problem}
        </p>
      ) : null}
      <Field
        label="For order numbers"
        htmlFor={`${id}-orders`}
        hint="The order or orders this image is for, separated by commas: 116324,115443."
        required
      >
        <Input
          id={`${id}-orders`}
          value={row.orders}
          onChange={e => onOrders(e.target.value)}
          placeholder="116324"
          className="font-mono"
          autoComplete="off"
        />
      </Field>
    </fieldset>
  )
}
