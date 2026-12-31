'use client'

import type { JSX } from 'react'

import { SideSlot, type FramePhoto } from '@/components/production/frame-photo-uploads'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { FRAME_LONG_EDGE_PX, shrinkPhoto } from '@/lib/photo-upload'

export const EMPTY_VASE_PHOTO: FramePhoto = { blob: null, name: '', preview: null, problem: null }

interface HeartVaseInputsProps {
  line1: string
  line2: string
  photo: FramePhoto
  onLine1: (line1: string) => void
  onLine2: (line2: string) => void
  onPhoto: (photo: FramePhoto) => void
  /** With an order, anything left empty is read from it. */
  hasOrder: boolean
}

/**
 * The two lines and the photo, entered instead of read from the order: for
 * a customer who sent a new photo or a different spelling, or a card made
 * with no order at all.
 */
export function HeartVaseInputs({
  line1,
  line2,
  photo,
  onLine1,
  onLine2,
  onPhoto,
  hasOrder,
}: HeartVaseInputsProps): JSX.Element {
  async function choose(file: File | undefined): Promise<void> {
    if (photo.preview) URL.revokeObjectURL(photo.preview)
    if (!file) {
      onPhoto(EMPTY_VASE_PHOTO)
      return
    }
    const shrunk = await shrinkPhoto(file, FRAME_LONG_EDGE_PX)
    onPhoto(
      'error' in shrunk
        ? { blob: null, name: file.name, preview: null, problem: shrunk.error }
        : { blob: shrunk, name: file.name, preview: URL.createObjectURL(shrunk), problem: null },
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Field
        label="Line 1, the names"
        htmlFor="ihv-line-1"
        hint={
          hasOrder
            ? 'Empty keeps the order’s text-line-one, set as “Arkit & Priya”.'
            : 'Set in the script font, e.g. “Priya & Sahil”.'
        }
        required={!hasOrder}
      >
        <Input
          id="ihv-line-1"
          value={line1}
          maxLength={32}
          autoComplete="off"
          placeholder="Priya & Sahil"
          onChange={e => onLine1(e.target.value)}
        />
      </Field>
      <Field
        label="Line 2, under the names"
        htmlFor="ihv-line-2"
        hint={
          hasOrder
            ? 'Empty keeps the order’s two-line-two. A date or a few words, in small capitals.'
            : 'Optional: a date or a few words, printed in small capitals.'
        }
      >
        <Input
          id="ihv-line-2"
          value={line2}
          maxLength={32}
          autoComplete="off"
          placeholder="14 . 02 . 2027"
          onChange={e => onLine2(e.target.value)}
        />
      </Field>
      <div className="max-w-xs">
        <SideSlot
          label={hasOrder ? 'Photo (empty keeps the order’s)' : 'Photo'}
          photo={photo}
          aspectClass="aspect-[52/61]"
          onChoose={file => void choose(file)}
        />
      </div>
    </div>
  )
}
