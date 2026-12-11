'use client'

import { format } from 'date-fns'
import { Download } from 'lucide-react'
import type { JSX } from 'react'

import { Button } from '@/components/ui/button'
import { checkoutsSheet } from '@/lib/abandoned-checkout-export'
import { groupActivity } from '@/lib/checkout-format'
import type { AbandonedCheckout } from '@/lib/validators/abandoned-checkouts'
import type { CallLog } from '@/lib/validators/call-logs'
import type { MessageLog } from '@/lib/validators/message-logs'
import { buildXlsx } from '@/lib/xlsx'

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface ExportCheckoutsButtonProps {
  /** Every checkout in the chosen period - not just the page or tab on screen. */
  checkouts: AbandonedCheckout[]
  attribution?: Record<string, string>
  agent: { calls: CallLog[]; messages: MessageLog[] }
  /** The period, for the file name: "abandoned-checkouts-dec-1-dec-11.xlsx". */
  periodLabel: string
}

function fileName(periodLabel: string): string {
  const slug = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `abandoned-checkouts-${slug || format(new Date(), 'yyyy-MM-dd')}.xlsx`
}

/**
 * Downloads the period's abandoned checkouts as an Excel file, built in the
 * browser from what the page already holds - one row per checkout, with the
 * call and WhatsApp counts as their own columns.
 */
export function ExportCheckoutsButton({
  checkouts,
  attribution,
  agent,
  periodLabel,
}: ExportCheckoutsButtonProps): JSX.Element {
  const download = (): void => {
    const activity = groupActivity(agent.calls, agent.messages)
    const bytes = buildXlsx(checkoutsSheet({ checkouts, activity, attribution }))
    const url = URL.createObjectURL(new Blob([bytes], { type: XLSX_TYPE }))
    const link = document.createElement('a')
    link.href = url
    link.download = fileName(periodLabel)
    link.click()
    // After the click has handed the file to the browser.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <Button variant="secondary" onClick={download} disabled={checkouts.length === 0}>
      <Download aria-hidden />
      Export to Excel
    </Button>
  )
}
