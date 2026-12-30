'use client'

import type { JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import {
  emptyFramePhotos,
  FramePhotoUploads,
  type FramePhotos,
} from '@/components/production/frame-photo-uploads'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { COUPLE_PHOTO_PLACES, COUPLE_PHRASES } from '@/lib/love-couple-frame'

const TRIGGER = 'bg-surface border-border h-10 rounded-xl px-3 text-sm shadow-xs'

/** What the operator entered by hand; photos as two pairs, 1 & 2 and 3 & 4. */
export interface CoupleManualValues {
  /** 1-5, or 0 for the order's phrase. */
  phrase: number
  name1: string
  name2: string
  pairs: [FramePhotos, FramePhotos]
}

export const EMPTY_COUPLE_MANUAL: CoupleManualValues = {
  phrase: 0,
  name1: '',
  name2: '',
  pairs: [emptyFramePhotos(), emptyFramePhotos()],
}

/** Photo 1 to 4 out of the two pairs. */
export function couplePhotos(
  m: CoupleManualValues,
): [Blob | null, Blob | null, Blob | null, Blob | null] {
  const [a, b] = m.pairs
  return [a.left.blob, a.right.blob, b.left.blob, b.right.blob]
}

interface CoupleFrameInputsProps {
  values: CoupleManualValues
  onChange: (values: CoupleManualValues) => void
  /** With an order, anything left empty is read from it. */
  hasOrder: boolean
}

/**
 * The phrase, both names and the four photos, typed or uploaded instead of
 * read from the order: for a customer who sent new photos or changed their
 * mind, or a frame made with no order at all.
 */
export function CoupleFrameInputs({
  values,
  onChange,
  hasOrder,
}: CoupleFrameInputsProps): JSX.Element {
  const phrases = [
    ...(hasOrder ? [{ id: 0, label: 'As in the order' }] : []),
    ...COUPLE_PHRASES.map(p => ({
      id: p.number,
      label: `${p.number}. ${p.title} – ${p.subtitle}`,
    })),
  ]
  const keepHint = hasOrder ? 'Empty keeps the order’s.' : undefined
  return (
    <div className="flex flex-col gap-4">
      <Field label="Phrase" hint="Always one of the five on the store.">
        <Select
          aria-label="Phrase"
          placeholder="Choose the phrase"
          selectedKey={hasOrder || values.phrase > 0 ? values.phrase : null}
          onSelectionChange={key => {
            if (key !== null) onChange({ ...values, phrase: Number(key) })
          }}
          className="w-full"
          triggerClassName={TRIGGER}
          popoverClassName="w-(--trigger-width)"
        >
          {phrases.map(p => (
            <SelectItem key={p.id} id={p.id}>
              {p.label}
            </SelectItem>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name 1" htmlFor="lcf-name-1" hint={keepHint}>
          <Input
            id="lcf-name-1"
            value={values.name1}
            maxLength={20}
            autoComplete="off"
            onChange={e => onChange({ ...values, name1: e.target.value })}
          />
        </Field>
        <Field label="Name 2" htmlFor="lcf-name-2" hint={keepHint}>
          <Input
            id="lcf-name-2"
            value={values.name2}
            maxLength={20}
            autoComplete="off"
            onChange={e => onChange({ ...values, name2: e.target.value })}
          />
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm">
          {hasOrder
            ? 'A photo chosen here replaces the order’s; leave one empty to keep the order’s.'
            : 'Choose all four photos.'}
        </p>
        {values.pairs.map((pair, i) => (
          <FramePhotoUploads
            key={i}
            photos={pair}
            onChange={photos => {
              const pairs: [FramePhotos, FramePhotos] = [...values.pairs]
              pairs[i] = photos
              onChange({ ...values, pairs })
            }}
            labels={{
              left: COUPLE_PHOTO_PLACES[i * 2] ?? '',
              right: COUPLE_PHOTO_PLACES[i * 2 + 1] ?? '',
            }}
            aspectClass="aspect-[4/5]"
          />
        ))}
      </div>
    </div>
  )
}
