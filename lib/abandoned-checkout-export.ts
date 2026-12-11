import { format } from 'date-fns'

import {
  type CheckoutActivity,
  NO_ACTIVITY,
  callMillis,
  checkoutStatus,
} from '@/lib/checkout-format'
import type { AbandonedCheckout, CheckoutAddress } from '@/lib/validators/abandoned-checkouts'
import type { XlsxCell, XlsxSheet } from '@/lib/xlsx'

/**
 * The Abandoned Checkouts list as a spreadsheet: one row per checkout, one
 * column per detail, and the agent's work as counts - calls (and how many
 * connected) and WhatsApp messages (and how many went) - beside the latest of
 * each, so the sheet answers "who did we reach, and how" without the drawer.
 */

interface Column {
  label: string
  width: number
  value: (row: ExportRow) => XlsxCell
}

interface ExportRow {
  checkout: AbandonedCheckout
  activity: CheckoutActivity
  /** 'ours', 'other' or 'unknown'; absent when the backend did not say. */
  attribution?: string
}

const STATUS: Record<ReturnType<typeof checkoutStatus>, string> = {
  recovered: 'Recovered',
  ready: 'Ready to call',
  'no-phone': 'No phone',
}

const RECOVERED_BY: Record<string, string> = {
  ours: 'Our code',
  other: 'Without our code',
  unknown: 'Unknown',
}

/** A timestamp in the reader's own time, as Excel reads it; blank when absent. */
function when(iso: string | null | undefined): string {
  if (!iso) return ''
  const t = Date.parse(iso)
  return Number.isNaN(t) ? '' : format(t, 'yyyy-MM-dd HH:mm')
}

function amount(raw: string): XlsxCell {
  if (raw.trim() === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : raw
}

function address(a: CheckoutAddress | null): string {
  if (!a) return ''
  return [a.name, a.address1, a.address2, a.city, a.province, a.zip, a.country, a.phone]
    .map(part => part.trim())
    .filter(Boolean)
    .join(', ')
}

function products(c: AbandonedCheckout): string {
  return c.line_items
    .map(li => {
      const name = li.variant_title ? `${li.title} (${li.variant_title})` : li.title
      return `${name} x${li.quantity}`
    })
    .join('; ')
}

function personalisation(c: AbandonedCheckout): string {
  const fromLines = c.line_items.flatMap(li => li.attributes)
  return [...c.attributes, ...fromLines]
    .filter(a => a.value.trim() !== '' && !a.key.startsWith('_'))
    .map(a => `${a.key}: ${a.value}`)
    .join('; ')
}

function lastCall(a: CheckoutActivity): string {
  const call = a.calls[0]
  if (!call) return ''
  return format(callMillis(call), 'yyyy-MM-dd HH:mm')
}

function callOutcome(a: CheckoutActivity): string {
  const call = a.calls[0]
  if (!call) return ''
  if (!call.connected) return call.failure_reason || 'Not connected'
  return call.disposition || 'Connected'
}

const COLUMNS: Column[] = [
  { label: 'Checkout ID', width: 18, value: r => r.checkout.name },
  { label: 'Status', width: 14, value: r => STATUS[checkoutStatus(r.checkout)] },
  { label: 'Abandoned at', width: 17, value: r => when(r.checkout.created_at) },
  { label: 'Last updated', width: 17, value: r => when(r.checkout.updated_at) },
  { label: 'Recovered at', width: 17, value: r => when(r.checkout.completed_at) },
  {
    label: 'Recovered by',
    width: 16,
    value: r => (r.checkout.completed_at ? (RECOVERED_BY[r.attribution ?? ''] ?? '') : ''),
  },
  { label: 'Customer', width: 22, value: r => r.checkout.customer_name },
  { label: 'Phone', width: 16, value: r => r.checkout.phone },
  { label: 'City', width: 14, value: r => r.checkout.city },
  { label: 'State', width: 14, value: r => r.checkout.province },
  { label: 'Items', width: 8, value: r => r.checkout.item_count },
  { label: 'Products', width: 40, value: r => products(r.checkout) },
  { label: 'SKUs', width: 22, value: r => r.checkout.line_items.map(li => li.sku).join(', ') },
  { label: 'Personalisation', width: 34, value: r => personalisation(r.checkout) },
  { label: 'Discount codes', width: 16, value: r => r.checkout.discount_codes.join(', ') },
  { label: 'Line items amount', width: 12, value: r => amount(r.checkout.line_items_amount) },
  { label: 'Subtotal', width: 11, value: r => amount(r.checkout.subtotal_amount) },
  { label: 'Discount', width: 11, value: r => amount(r.checkout.discount_amount) },
  { label: 'Tax', width: 10, value: r => amount(r.checkout.tax_amount) },
  { label: 'Total', width: 11, value: r => amount(r.checkout.total_amount) },
  { label: 'Currency', width: 9, value: r => r.checkout.currency },
  { label: 'Calls', width: 8, value: r => r.activity.calls.length },
  {
    label: 'Calls connected',
    width: 10,
    value: r => r.activity.calls.filter(c => c.connected).length,
  },
  { label: 'Last call at', width: 17, value: r => lastCall(r.activity) },
  { label: 'Last call outcome', width: 24, value: r => callOutcome(r.activity) },
  { label: 'WhatsApp messages', width: 11, value: r => r.activity.messages.length },
  {
    label: 'WhatsApp sent',
    width: 10,
    value: r => r.activity.messages.filter(m => m.status === 'sent').length,
  },
  { label: 'Last WhatsApp at', width: 17, value: r => when(r.activity.messages[0]?.created_at) },
  { label: 'Note', width: 24, value: r => r.checkout.note },
  { label: 'Shipping address', width: 40, value: r => address(r.checkout.shipping_address) },
  { label: 'Billing address', width: 40, value: r => address(r.checkout.billing_address) },
  { label: 'Recovery link', width: 40, value: r => r.checkout.recovery_url },
]

export interface CheckoutExportInput {
  checkouts: AbandonedCheckout[]
  activity: Map<string, CheckoutActivity>
  attribution?: Record<string, string>
}

/** The sheet, newest checkout first. */
export function checkoutsSheet({
  checkouts,
  activity,
  attribution,
}: CheckoutExportInput): XlsxSheet {
  const rows = [...checkouts]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map(checkout => {
      const row: ExportRow = {
        checkout,
        activity: activity.get(checkout.id) ?? NO_ACTIVITY,
        attribution: attribution?.[checkout.id],
      }
      return COLUMNS.map(col => col.value(row))
    })
  return {
    name: 'Abandoned checkouts',
    header: COLUMNS.map(c => c.label),
    widths: COLUMNS.map(c => c.width),
    rows,
  }
}
