import {
  DEFAULT_PERIOD,
  type PeriodUnit,
  type PeriodValue,
} from '@/components/production/date-range'

/**
 * The Agent overview's period, to and from the URL.
 *
 * ?unit=week&anchor=2026-10-13, ?unit=custom&from=…&to=…, ?unit=all. Anything
 * unreadable falls back to this week rather than to an error: a mangled link
 * should still open the page.
 */

const UNITS: PeriodUnit[] = ['week', 'month', 'all', 'custom']
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export type PeriodSearch = Partial<Record<'unit' | 'anchor' | 'from' | 'to', string>>

function day(raw: string | undefined): string {
  return raw && DAY_PATTERN.test(raw) ? raw : ''
}

export function periodFromSearch(search: PeriodSearch): PeriodValue {
  const unit = UNITS.find(u => u === search.unit)
  if (!unit) return DEFAULT_PERIOD
  if (unit === 'custom') {
    return { unit, anchor: '', from: day(search.from), to: day(search.to) }
  }
  return { unit, anchor: day(search.anchor) }
}

export function periodToSearch(period: PeriodValue): string {
  const params = new URLSearchParams({ unit: period.unit })
  if (period.unit === 'custom') {
    if (period.from) params.set('from', period.from)
    if (period.to) params.set('to', period.to)
  } else if (period.anchor) {
    params.set('anchor', period.anchor)
  }
  return params.toString()
}

/** The backend keeps abandoned checkouts this far back, and no further. */
export const MAX_ABANDONED_DAYS = 180
const DAY_MS = 86_400_000

/** "The last n days, up to now" as a custom period: the page's default. */
export function lastDaysPeriod(days: number, now: Date): PeriodValue {
  const from = new Date(now.getTime() - (days - 1) * DAY_MS)
  return { unit: 'custom', anchor: '', from: from.toISOString().slice(0, 10) }
}

/**
 * How many days of checkouts to ask the backend for so a period is covered:
 * back to the period's first day, capped at what the backend keeps. clipped
 * says the period reaches past that, so the page can say so.
 */
export function windowDaysFor(from: Date, now: Date): { days: number; clipped: boolean } {
  const needed = Math.ceil((now.getTime() - from.getTime()) / DAY_MS) + 1
  if (!Number.isFinite(needed) || needed > MAX_ABANDONED_DAYS) {
    return { days: MAX_ABANDONED_DAYS, clipped: true }
  }
  return { days: Math.max(1, needed), clipped: false }
}
