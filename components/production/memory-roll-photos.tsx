'use client'

import type { JSX } from 'react'

import { SideSlot, type FramePhoto } from '@/components/production/frame-photo-uploads'
import { Input } from '@/components/ui/input'
import { ROLL_LONG_EDGE_PX } from '@/lib/memory-roll'
import { shrinkPhoto } from '@/lib/photo-upload'

export const EMPTY_ROLL_PHOTO: FramePhoto = { blob: null, name: '', preview: null, problem: null }

interface MemoryRollPhotosProps {
  /** How many photos the roll has: that many slots are shown. */
  count: number
  photos: FramePhoto[]
  captions: string[]
  onPhotos: (photos: FramePhoto[]) => void
  onCaptions: (captions: string[]) => void
}

/**
 * One slot per photo along the strip, each with an optional caption printed
 * under it on the film, as the designer's maker offers.
 */
export function MemoryRollPhotos({
  count,
  photos,
  captions,
  onPhotos,
  onCaptions,
}: MemoryRollPhotosProps): JSX.Element {
  async function choose(i: number, file: File | undefined): Promise<void> {
    const old = photos[i]
    if (old?.preview) URL.revokeObjectURL(old.preview)
    let next: FramePhoto = EMPTY_ROLL_PHOTO
    if (file) {
      const shrunk = await shrinkPhoto(file, ROLL_LONG_EDGE_PX)
      next =
        'error' in shrunk
          ? { blob: null, name: file.name, preview: null, problem: shrunk.error }
          : { blob: shrunk, name: file.name, preview: URL.createObjectURL(shrunk), problem: null }
    }
    onPhotos(photos.map((p, j) => (j === i ? next : p)))
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {photos.slice(0, count).map((photo, i) => (
        <div key={i} className="flex flex-col gap-2">
          <SideSlot
            label={`Photo ${i + 1}`}
            photo={photo}
            aspectClass="aspect-[25/19]"
            onChoose={file => void choose(i, file)}
          />
          <Input
            aria-label={`Caption under photo ${i + 1}`}
            placeholder="Caption (optional)"
            value={captions[i] ?? ''}
            maxLength={28}
            autoComplete="off"
            onChange={e => onCaptions(captions.map((c, j) => (j === i ? e.target.value : c)))}
          />
        </div>
      ))}
    </div>
  )
}
