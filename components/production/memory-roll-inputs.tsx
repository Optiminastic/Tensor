'use client'

import type { JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import type { FramePhoto } from '@/components/production/frame-photo-uploads'
import { EMPTY_ROLL_PHOTO, MemoryRollPhotos } from '@/components/production/memory-roll-photos'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { MAX_ROLL_PHOTOS, MIN_ROLL_PHOTOS, ROLL_COLOURS, type RollColour } from '@/lib/memory-roll'

const TRIGGER = 'bg-surface border-border h-10 rounded-xl px-3 text-sm shadow-xs'
const AS_ORDER = 'order'

/** What the operator entered by hand. */
export interface RollManualValues {
  /** Empty keeps the order's colour. */
  colour: RollColour | ''
  name1: string
  name2: string
  /** 4-8, or 0 for the order's count. */
  count: number
  end: string
  captions: string[]
  photos: FramePhoto[]
}

export const EMPTY_ROLL_MANUAL: RollManualValues = {
  colour: '',
  name1: '',
  name2: '',
  count: 0,
  end: '',
  captions: Array.from({ length: MAX_ROLL_PHOTOS }, () => ''),
  photos: Array.from({ length: MAX_ROLL_PHOTOS }, () => EMPTY_ROLL_PHOTO),
}

interface MemoryRollInputsProps {
  values: RollManualValues
  onChange: (values: RollManualValues) => void
  /** With an order, anything left empty is read from it. */
  hasOrder: boolean
}

const COUNTS = Array.from(
  { length: MAX_ROLL_PHOTOS - MIN_ROLL_PHOTOS + 1 },
  (_, i) => MIN_ROLL_PHOTOS + i,
)

/**
 * The can colour, both names, the number of photos and the photos themselves,
 * entered instead of read from the order: for a customer who sent new photos
 * or changed their mind, or a roll made with no order at all.
 */
export function MemoryRollInputs({
  values,
  onChange,
  hasOrder,
}: MemoryRollInputsProps): JSX.Element {
  const keepHint = hasOrder ? 'Empty keeps the order’s.' : undefined
  const shown = values.count || (hasOrder ? MAX_ROLL_PHOTOS : MIN_ROLL_PHOTOS)
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Can colour" hint="Option 1 on the store is red, 2 pink, 3 golden.">
          <Select
            aria-label="Can colour"
            placeholder="Choose the colour"
            selectedKey={values.colour || (hasOrder ? AS_ORDER : null)}
            onSelectionChange={key => {
              if (key !== null)
                onChange({ ...values, colour: key === AS_ORDER ? '' : (key as RollColour) })
            }}
            className="w-full"
            triggerClassName={TRIGGER}
            popoverClassName="w-(--trigger-width)"
          >
            {[
              ...(hasOrder ? [{ key: AS_ORDER, label: 'As in the order' }] : []),
              ...ROLL_COLOURS,
            ].map(c => (
              <SelectItem key={c.key} id={c.key}>
                {c.label}
              </SelectItem>
            ))}
          </Select>
        </Field>
        <Field label="Number of photos" hint="4 are included; up to 8.">
          <Select
            aria-label="Number of photos"
            placeholder="Choose how many"
            selectedKey={values.count || (hasOrder ? 0 : null)}
            onSelectionChange={key => {
              if (key !== null) onChange({ ...values, count: Number(key) })
            }}
            className="w-full"
            triggerClassName={TRIGGER}
            popoverClassName="w-(--trigger-width)"
          >
            {[...(hasOrder ? [0] : []), ...COUNTS].map(n => (
              <SelectItem key={n} id={n}>
                {n === 0 ? 'As in the order' : `${n} photos`}
              </SelectItem>
            ))}
          </Select>
        </Field>
        <Field label="First name" htmlFor="mr-name-1" hint={keepHint}>
          <Input
            id="mr-name-1"
            value={values.name1}
            maxLength={20}
            autoComplete="off"
            onChange={e => onChange({ ...values, name1: e.target.value })}
          />
        </Field>
        <Field label="Second name" htmlFor="mr-name-2" hint={keepHint}>
          <Input
            id="mr-name-2"
            value={values.name2}
            maxLength={20}
            autoComplete="off"
            onChange={e => onChange({ ...values, name2: e.target.value })}
          />
        </Field>
      </div>
      <Field
        label="Words on the last frame"
        htmlFor="mr-end"
        hint="Empty prints “To be continued…”."
      >
        <Input
          id="mr-end"
          value={values.end}
          maxLength={40}
          autoComplete="off"
          onChange={e => onChange({ ...values, end: e.target.value })}
        />
      </Field>
      <p className="text-muted-foreground text-sm">
        {hasOrder
          ? 'A photo chosen here replaces the order’s; leave one empty to keep the order’s.'
          : `Choose all ${shown} photos.`}
      </p>
      <MemoryRollPhotos
        count={shown}
        photos={values.photos}
        captions={values.captions}
        onPhotos={photos => onChange({ ...values, photos })}
        onCaptions={captions => onChange({ ...values, captions })}
      />
    </div>
  )
}
