'use client'

import type { JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import { SideSlot, type FramePhoto } from '@/components/production/frame-photo-uploads'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { LampRequest } from '@/lib/moon-lamp'
import { FRAME_LONG_EDGE_PX, shrinkPhoto } from '@/lib/photo-upload'

export const EMPTY_LAMP_PHOTO: FramePhoto = { blob: null, name: '', preview: null, problem: null }

/** At most this many characters fit on the moon (Tensor-Core's maxLampText). */
const MAX_LAMP_TEXT = 40

const TRIGGER = 'bg-surface border-border h-10 rounded-xl px-3 text-sm shadow-xs'

export type LampSize = LampRequest['size']

interface LampInputsProps {
  /** The 3D Moon Lamp takes a size; the Night Lamp does not. */
  moon: boolean
  text: string
  size: LampSize
  photo: FramePhoto
  onText: (text: string) => void
  onSize: (size: LampSize) => void
  onPhoto: (photo: FramePhoto) => void
  /** With an order, anything left empty is read from it. */
  hasOrder: boolean
}

/**
 * The lamp's text, photo and (for the moon) size, entered instead of read
 * from the order: for a customer who sent a new photo or other words, or a
 * lamp made with no order at all.
 */
export function LampInputs({
  moon,
  text,
  size,
  photo,
  onText,
  onSize,
  onPhoto,
  hasOrder,
}: LampInputsProps): JSX.Element {
  async function choose(file: File | undefined): Promise<void> {
    if (photo.preview) URL.revokeObjectURL(photo.preview)
    if (!file) {
      onPhoto(EMPTY_LAMP_PHOTO)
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
      {moon ? (
        <Field
          label="Size"
          hint={hasOrder ? 'Empty keeps the size of the order’s SKU (4P / 5P / 6P).' : undefined}
          required={!hasOrder}
        >
          <Select
            aria-label="Size"
            placeholder={hasOrder ? 'From the order' : 'Choose the size'}
            selectedKey={size || null}
            onSelectionChange={key => onSize(key === null ? '' : (String(key) as LampSize))}
            className="w-full"
            triggerClassName={TRIGGER}
            popoverClassName="w-(--trigger-width)"
          >
            <SelectItem id="4">4 inch</SelectItem>
            <SelectItem id="5">5 inch</SelectItem>
            <SelectItem id="6">6 inch</SelectItem>
          </Select>
        </Field>
      ) : null}
      <Field
        label="Text on the moon"
        htmlFor="lamp-text"
        hint={
          hasOrder
            ? `Empty keeps the order’s text-moon. At most ${MAX_LAMP_TEXT} characters.`
            : `Optional, at most ${MAX_LAMP_TEXT} characters.`
        }
      >
        <Input
          id="lamp-text"
          value={text}
          maxLength={MAX_LAMP_TEXT}
          autoComplete="off"
          placeholder="Priya & Sahil"
          onChange={e => onText(e.target.value)}
        />
      </Field>
      <div className="max-w-xs">
        <SideSlot
          label={
            hasOrder
              ? 'Photo (empty keeps the order’s)'
              : moon
                ? 'Photo (optional: none makes a plain moon)'
                : 'Photo'
          }
          photo={photo}
          aspectClass="aspect-square"
          onChoose={file => void choose(file)}
        />
      </div>
    </div>
  )
}
