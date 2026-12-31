'use client'

import type { JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import { SideSlot, type FramePhoto } from '@/components/production/frame-photo-uploads'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { NameStandSize } from '@/lib/name-stand'
import { FRAME_LONG_EDGE_PX, shrinkPhoto } from '@/lib/photo-upload'

const TRIGGER = 'bg-surface border-border h-10 rounded-xl px-3 text-sm shadow-xs'

export const EMPTY_STAND_PHOTO: FramePhoto = { blob: null, name: '', preview: null, problem: null }

const SIZES: { id: NameStandSize | 'auto'; label: string }[] = [
  { id: 'auto', label: 'By the name’s length' },
  { id: 'Small', label: 'Small 6 × 9 cm (names up to 9 cm)' },
  { id: 'Medium', label: 'Medium 9 × 9 cm (names 9 to 15 cm)' },
  { id: 'Large', label: 'Large 15 × 10 cm (names 15 to 22 cm)' },
]

interface NameStandInputsProps {
  name: string
  size: NameStandSize
  photo: FramePhoto
  onName: (name: string) => void
  onSize: (size: NameStandSize) => void
  onPhoto: (photo: FramePhoto) => void
  /** With an order, anything left empty is read from it. */
  hasOrder: boolean
}

/**
 * The name, the print size and the photo, entered instead of read from the
 * order: for a new photo, a corrected name, or a print with no order at all.
 */
export function NameStandInputs({
  name,
  size,
  photo,
  onName,
  onSize,
  onPhoto,
  hasOrder,
}: NameStandInputsProps): JSX.Element {
  async function choose(file: File | undefined): Promise<void> {
    if (photo.preview) URL.revokeObjectURL(photo.preview)
    if (!file) {
      onPhoto(EMPTY_STAND_PHOTO)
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
        label="Name"
        htmlFor="mns-name"
        hint={
          hasOrder
            ? 'Empty keeps the order’s name. A-Z, 0-9 and & only, up to 10.'
            : 'A-Z, 0-9 and & only, up to 10. It sets the photo size.'
        }
        required={!hasOrder}
      >
        <Input
          id="mns-name"
          value={name}
          maxLength={10}
          autoComplete="off"
          placeholder="ARYAN"
          className="uppercase"
          onChange={e => onName(e.target.value)}
        />
      </Field>
      <Field
        label="Photo size"
        hint="Leave it on the name’s length unless the customer asked otherwise."
      >
        <Select
          aria-label="Photo size"
          selectedKey={size || 'auto'}
          onSelectionChange={key => {
            if (key !== null) onSize(key === 'auto' ? '' : (String(key) as NameStandSize))
          }}
          className="w-full"
          triggerClassName={TRIGGER}
          popoverClassName="w-(--trigger-width)"
        >
          {SIZES.map(s => (
            <SelectItem key={s.id} id={s.id}>
              {s.label}
            </SelectItem>
          ))}
        </Select>
      </Field>
      <div className="max-w-xs">
        <SideSlot
          label={hasOrder ? 'Photo (empty keeps the order’s)' : 'Photo'}
          photo={photo}
          aspectClass="aspect-square"
          onChoose={file => void choose(file)}
        />
      </div>
    </div>
  )
}
