'use client'

import { ImageUp } from 'lucide-react'
import { useId, type JSX } from 'react'

import { Input } from '@/components/ui/input'
import { FRAME_LONG_EDGE_PX, PHOTO_ACCEPT, shrinkPhoto } from '@/lib/photo-upload'

/** One side of the frame: the photo as it will be uploaded, already shrunk. */
export interface FramePhoto {
  blob: Blob | null
  name: string
  /** An object URL of `blob`, for the thumbnail. */
  preview: string | null
  /** Why the chosen file could not be used. */
  problem: string | null
}

export type FramePhotos = { left: FramePhoto; right: FramePhoto }

export function emptyFramePhotos(): FramePhotos {
  const empty: FramePhoto = { blob: null, name: '', preview: null, problem: null }
  return { left: empty, right: { ...empty } }
}

interface FramePhotoUploadsProps {
  photos: FramePhotos
  onChange: (photos: FramePhotos) => void
  /** The two slots' names; the DNP frame's left and right by default. */
  labels?: { left: string; right: string }
  /** The thumbnail's shape: the DNP frame's tall photo by default. */
  aspectClass?: string
}

const DNP_LABELS = { left: 'Left photo', right: 'Right photo' }
const SIDES = ['left', 'right'] as const

/**
 * The two photos of a DNP photo frame, chosen by hand instead of read from the
 * order: for an order with no photos, or a customer who sent new ones by
 * message. Each is cut into 9 strips, exactly as the order's own would be.
 */
export function FramePhotoUploads({
  photos,
  onChange,
  labels = DNP_LABELS,
  aspectClass = 'aspect-[2/3]',
}: FramePhotoUploadsProps): JSX.Element {
  async function choose(side: 'left' | 'right', file: File | undefined): Promise<void> {
    const old = photos[side]
    if (old.preview) URL.revokeObjectURL(old.preview)
    if (!file) {
      onChange({ ...photos, [side]: { blob: null, name: '', preview: null, problem: null } })
      return
    }
    const shrunk = await shrinkPhoto(file, FRAME_LONG_EDGE_PX)
    const next: FramePhoto =
      'error' in shrunk
        ? { blob: null, name: file.name, preview: null, problem: shrunk.error }
        : { blob: shrunk, name: file.name, preview: URL.createObjectURL(shrunk), problem: null }
    onChange({ ...photos, [side]: next })
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {SIDES.map(side => (
        <SideSlot
          key={side}
          label={labels[side]}
          photo={photos[side]}
          aspectClass={aspectClass}
          onChoose={file => void choose(side, file)}
        />
      ))}
    </div>
  )
}

export interface SideSlotProps {
  label: string
  photo: FramePhoto
  aspectClass: string
  onChoose: (file: File | undefined) => void
}

/** One photo slot: its thumbnail, a file picker and why a file could not be used. */
export function SideSlot({ label, photo, aspectClass, onChoose }: SideSlotProps): JSX.Element {
  const id = useId()
  return (
    <fieldset className="border-border flex flex-col gap-3 rounded-2xl border p-4">
      <legend className="text-sm font-medium">{label}</legend>
      {photo.preview ? (
        // An object URL of the photo just chosen; next/image cannot optimise it.
        <img
          src={photo.preview}
          alt={`${label}: ${photo.name}`}
          className={`border-border w-full rounded-xl border object-cover ${aspectClass}`}
        />
      ) : (
        <div
          className={`bg-surface-muted text-muted-foreground flex w-full items-center justify-center rounded-xl ${aspectClass}`}
        >
          <ImageUp className="size-6" aria-hidden />
        </div>
      )}
      <Input
        id={`${id}-file`}
        type="file"
        accept={PHOTO_ACCEPT}
        aria-label={`${label} file`}
        onChange={e => onChoose(e.target.files?.[0])}
        className="text-sm"
      />
      {photo.problem ? (
        <p role="alert" className="text-danger text-sm">
          {photo.problem}
        </p>
      ) : null}
    </fieldset>
  )
}
