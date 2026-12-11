import type { Metadata } from 'next'
import type { JSX } from 'react'

import { AbandonedCheckoutsTable } from '@/components/agent/abandoned-checkouts-table'
import { AgentPeriodPicker } from '@/components/agent/agent-period-picker'
import { ExportCheckoutsButton } from '@/components/agent/export-checkouts-button'
import { isWithinDateRange, periodLabel, resolvePeriod } from '@/components/production/date-range'
import { ProductionPageHeader } from '@/components/production/production-page-header'
import {
  MAX_ABANDONED_DAYS,
  type PeriodSearch,
  lastDaysPeriod,
  periodFromSearch,
  windowDaysFor,
} from '@/lib/agent-period'
import { requirePermission } from '@/lib/authz'
import { resolveBackendToken } from '@/lib/backend-token'
import type { AbandonedCheckout } from '@/lib/validators/abandoned-checkouts'
import {
  AbandonedCheckoutsServiceError,
  listAbandonedCheckouts,
} from '@/services/abandoned-checkouts.service'
import {
  type AgentData,
  type AgentDataReach,
  NO_AGENT_DATA,
  loadAgentData,
} from '@/services/agent-data.service'
import { getVoiceStatus } from '@/services/voice-calls.service'

export const metadata: Metadata = { title: 'Abandoned Checkouts' }

export const dynamic = 'force-dynamic'

interface AbandonedCheckoutPageProps {
  params: Promise<{ brand: string }>
  searchParams: Promise<PeriodSearch>
}

/** What the page opens on, as it always has: the last 30 days. */
const DEFAULT_DAYS = 30

/**
 * Reads the calls and messages back as far as the checkouts, so the counts
 * (and the export's columns) cover an older period too. Within the usual 30
 * days nothing changes; past it, the call window follows the period and the
 * message rows grow with it, to the backend's 1000.
 */
function agentReach(days: number): AgentDataReach | undefined {
  if (days <= DEFAULT_DAYS) return undefined
  return { days, rows: Math.min(1000, Math.ceil((200 * days) / DEFAULT_DAYS)) }
}

/**
 * Checkouts a customer started and walked away from, live from Shopify, with
 * everything the win-back agent did about each one in its drawer.
 *
 * Nothing is stored for the checkouts themselves. There is no state to keep
 * yet - no row is marked handled - so a table and a sync job would buy
 * staleness and a migration for nothing.
 *
 * FOUR SOURCES, read side by side and failing apart. The checkouts are
 * Shopify's; the calls are Sarvam's analytics API; the messages are Tensor's
 * own ledger; the template is Meta's. Sarvam being unreachable must not take
 * the list down with it - the list is worth reading even when the transcripts
 * are not there.
 */
export default async function AbandonedCheckoutPage({
  params,
  searchParams,
}: AbandonedCheckoutPageProps): Promise<JSX.Element> {
  const { brand } = await params
  await requirePermission('order:read', `/dashboard/${brand}`)

  // The period lives in the URL, like the Agent overview's. The backend is
  // asked for enough days to reach the period's first day, and only the
  // checkouts inside it are shown - and exported.
  const search = await searchParams
  const now = new Date()
  const period = search.unit ? periodFromSearch(search) : lastDaysPeriod(DEFAULT_DAYS, now)
  const range = resolvePeriod(period, now)
  const window = windowDaysFor(range.from, now)
  const label = periodLabel(period, now)

  let checkouts: AbandonedCheckout[] = []
  let attribution: Record<string, string> = {}
  let error: string | null = null
  // Asked up front so a Call button is never offered that cannot work.
  let callingEnabled = false
  let agent: AgentData = NO_AGENT_DATA

  const { token, error: tokenError } = await resolveBackendToken()
  if (!token) {
    error = tokenError ?? 'Your session has expired. Sign in again.'
  } else {
    const [response, voice, agentData] = await Promise.all([
      listAbandonedCheckouts(token, brand, window.days).then(
        ok => ok,
        (err: unknown) =>
          err instanceof AbandonedCheckoutsServiceError
            ? err.message
            : 'Could not load abandoned checkouts.',
      ),
      // A failure here must not take the table down: the list is worth
      // reading even when nobody can be rung.
      getVoiceStatus(token).catch(() => null),
      loadAgentData(token, brand, agentReach(window.days)),
    ])
    agent = agentData
    callingEnabled = voice?.configured ?? false
    if (typeof response === 'string') error = response
    else {
      checkouts = response.items.filter(c => isWithinDateRange(c.created_at, range))
      // Absent from a Tensor-Core that predates it; the table then
      // simply shows no arrow rather than a wrong one.
      attribution = response.attribution ?? {}
    }
  }

  return (
    <main className="flex w-full flex-col gap-8 px-4 py-10 sm:px-6 md:px-8">
      <ProductionPageHeader
        eyebrow="Agent"
        title="Abandoned Checkouts"
        description={
          window.clipped
            ? `Baskets a customer started and did not finish. Shopify's list reaches back ${MAX_ABANDONED_DAYS} days, so this shows the last ${MAX_ABANDONED_DAYS} days of the period.`
            : "Baskets a customer started and did not finish. Open one for its details, the agent's call and the messages sent."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AgentPeriodPicker value={period} />
            <ExportCheckoutsButton
              checkouts={checkouts}
              attribution={attribution}
              agent={{ calls: agent.calls, messages: agent.messages }}
              periodLabel={label}
            />
          </div>
        }
      />

      {error ? (
        <p role="alert" className="bg-danger-subtle text-danger rounded-2xl px-4 py-3 text-sm">
          {error}
        </p>
      ) : checkouts.length === 0 ? (
        // Shopify only records a checkout as abandoned once the customer
        // entered contact details, so an empty list is the normal state for a
        // quiet day rather than a broken page.
        <p className="text-muted-foreground rounded-md border border-dashed px-4 py-8 text-center text-sm">
          No abandoned checkouts in{' '}
          {label.toLowerCase().startsWith('from') || label.toLowerCase().startsWith('until')
            ? 'the period'
            : label.toLowerCase()}
          . Shopify only records one once the customer has entered their contact details.
        </p>
      ) : (
        <AbandonedCheckoutsTable
          checkouts={checkouts}
          attribution={attribution}
          agent={{ calls: agent.calls, messages: agent.messages }}
          context={{ brand, errors: agent.errors, template: agent.template, callingEnabled }}
        />
      )}
    </main>
  )
}
