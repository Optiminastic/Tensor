'use client'

import type { JSX } from 'react'

import { Select, SelectItem } from '@/components/base/select/select'
import { FramePhotoUploads, type FramePhotos } from '@/components/production/frame-photo-uploads'
import { Field } from '@/components/ui/field'
import { SECRET_MESSAGES, type SecretLight } from '@/lib/secret-frame'

const TRIGGER = 'bg-surface border-border h-10 rounded-xl px-3 text-sm shadow-xs'

/** What the operator entered by hand for one frame. */
export interface SecretManualValues {
  light: SecretLight
  /** 1-5, or 0 for the order's own message. */
  message: number
  photos: FramePhotos
}

interface SecretFrameInputsProps {
  values: SecretManualValues
  onChange: (values: SecretManualValues) => void
  /** With an order, anything left as "as in the order" is read from it. */
  hasOrder: boolean
}

/** A message's name in the list, worded for the light chosen. */
function messageLabel(m: (typeof SECRET_MESSAGES)[number], light: SecretLight): string {
  if (light === 'on') return `${m.number}. ${m.on}`
  if (light === 'off') return `${m.number}. ${m.off}`
  return `${m.number}. ${m.off} → ${m.on}`
}

/**
 * Light, message and the two photos, typed or uploaded instead of read from
 * the order: for a customer who sent new photos or changed their mind, or a
 * frame made with no order at all.
 */
export function SecretFrameInputs({
  values,
  onChange,
  hasOrder,
}: SecretFrameInputsProps): JSX.Element {
  const lights: { id: SecretLight; label: string }[] = [
    ...(hasOrder ? [{ id: 'order' as const, label: 'As in the order' }] : []),
    { id: 'on', label: 'ON: photo sheet + secret words (2 papers)' },
    { id: 'off', label: 'OFF: photo sheet only (1 paper)' },
  ]
  const messages = [
    ...(hasOrder ? [{ id: 0, label: 'As in the order' }] : []),
    ...SECRET_MESSAGES.map(m => ({ id: m.number, label: messageLabel(m, values.light) })),
  ]
  return (
    <div className="flex flex-col gap-4">
      <Field label="Light" hint="ON adds the secret words sheet, which shows only when lit.">
        <Select
          aria-label="Light"
          placeholder="Choose ON or OFF"
          selectedKey={hasOrder || values.light !== 'order' ? values.light : null}
          onSelectionChange={key => {
            if (key !== null) onChange({ ...values, light: String(key) as SecretLight })
          }}
          className="w-full"
          triggerClassName={TRIGGER}
          popoverClassName="w-(--trigger-width)"
        >
          {lights.map(l => (
            <SelectItem key={l.id} id={l.id}>
              {l.label}
            </SelectItem>
          ))}
        </Select>
      </Field>
      <Field label="Message" hint="Always one of the five; the words follow the light chosen.">
        <Select
          aria-label="Message"
          placeholder="Choose the message"
          selectedKey={hasOrder || values.message > 0 ? values.message : null}
          onSelectionChange={key => {
            if (key !== null) onChange({ ...values, message: Number(key) })
          }}
          className="w-full"
          triggerClassName={TRIGGER}
          popoverClassName="w-(--trigger-width)"
        >
          {messages.map(m => (
            <SelectItem key={m.id} id={m.id}>
              {m.label}
            </SelectItem>
          ))}
        </Select>
      </Field>
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm">
          {hasOrder
            ? 'A photo chosen here replaces the order’s; leave one empty to keep the order’s.'
            : 'Choose both photos. The top one fills above the band, the bottom one below it.'}
        </p>
        <FramePhotoUploads
          photos={values.photos}
          onChange={photos => onChange({ ...values, photos })}
          labels={{ left: 'Top photo', right: 'Bottom photo' }}
          aspectClass="aspect-[2/1]"
        />
      </div>
    </div>
  )
}
