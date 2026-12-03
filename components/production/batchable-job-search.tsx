'use client'

import { Loader2, Search } from 'lucide-react'
import type { JSX } from 'react'

import { Input } from '@/components/ui/input'
import type { BatchableJob } from '@/lib/validators/custom-batch'

/**
 * The bed as it stands, which is what decides whether a job may still join it.
 *
 * `key` is empty until something is chosen — before that everything is offered,
 * and after it nothing of another colour is.
 */
export interface BedSoFar {
  key: string
  colour: string
  placesUsed: number
  unitsPerBed: number
}

interface BatchableJobSearchProps {
  jobs: BatchableJob[]
  /** How many matched in the backend, which can exceed what was returned. */
  total: number
  /** The search hit the backend's ceiling, so `total` is a floor. */
  more: boolean
  chosen: string[]
  bed: BedSoFar
  query: string
  loading: boolean
  onQueryChange: (query: string) => void
  onPick: (job: BatchableJob) => void
  /** Every job of one order at once, for "Add the whole order". */
  onPickOrder: (jobs: BatchableJob[]) => void
}

/**
 * Finding the plank you mean, by the number the floor calls it.
 *
 * Typed, not browsed. Somebody opens this because a named job has to go on a
 * plate — a customer rang, a plank printed badly, a spool is nearly out — and
 * the job number is what the queue, the issues board and the plate itself all
 * call that plank. The matching happens in the backend, over every job the shop
 * has, so a job from a shipped order is as reachable as one waiting.
 *
 * The first pick decides the bed. A plate is sliced once against one filament
 * load, so everything after it must share that colour, material and nozzle
 * setup. While browsing, jobs that cannot join are not suggested at all. While
 * SEARCHING they are shown, greyed, with the reason: a search for JOB-1000008
 * that returns nothing cannot tell "wrong colour" from "no such job", and the
 * person typing it has asked a direct question about that plank.
 */
export function BatchableJobSearch({
  jobs,
  total,
  more,
  chosen,
  bed,
  query,
  loading,
  onQueryChange,
  onPick,
  onPickOrder,
}: BatchableJobSearchProps): JSX.Element {
  const offered = jobs.filter(job => !chosen.includes(job.job_id))
  const orders = ordersMatching(offered, query)

  return (
    <div className="flex flex-col gap-2">
      <label className="relative flex items-center">
        <Search className="text-muted-foreground absolute left-2.5 size-3.5" aria-hidden />
        <Input
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          placeholder="Type any order number, job number or product"
          aria-label="Search jobs to add to this bed"
          className="pl-8"
        />
        {loading ? (
          <Loader2 className="text-muted-foreground absolute right-2.5 size-3.5 animate-spin" />
        ) : null}
      </label>

      {offered.length === 0 ? (
        <p className="text-muted-foreground border-border rounded-md border p-4 text-center text-sm">
          {emptyNote(query, bed, loading)}
        </p>
      ) : (
        <ul className="border-border max-h-72 overflow-y-auto rounded-md border">
          {orders.map(order => (
            <OrderRow key={order.number} order={order} bed={bed} onPickOrder={onPickOrder} />
          ))}
          {offered.map(job => (
            <JobRow key={job.job_id} job={job} blocked={blockedFor(job, bed)} onPick={onPick} />
          ))}
        </ul>
      )}

      {total > jobs.length ? (
        <p className="text-subtle-foreground text-xs">
          Showing {jobs.length} of {total}
          {more ? '+' : ''}. Type a job or order number to narrow it.
        </p>
      ) : null}
    </div>
  )
}

/** What to say when the search comes back with nothing. */
function emptyNote(query: string, bed: BedSoFar, loading: boolean): string {
  if (loading) return 'Searching…'
  if (query.trim() !== '') return `No job matches “${query.trim()}”.`
  if (bed.key !== '') return 'No other job can share this bed. Search one by number to see why.'
  return 'No job is waiting. Search one by number to put it on a bed anyway.'
}

interface JobRowProps {
  job: BatchableJob
  /** Why this job cannot be picked, or null when it can. */
  blocked: string | null
  onPick: (job: BatchableJob) => void
}

function JobRow({ job, blocked, onPick }: JobRowProps): JSX.Element {
  return (
    <li className="border-border border-b last:border-b-0">
      <button
        type="button"
        disabled={blocked !== null}
        onClick={() => onPick(job)}
        className={`flex w-full items-center gap-3 p-2 text-left text-sm ${
          blocked !== null ? 'opacity-50' : 'hover:bg-surface-muted cursor-pointer'
        }`}
      >
        <span className="font-mono text-xs tabular-nums">{job.job_number}</span>
        <span className="min-w-0 flex-1 truncate">{job.product || 'Untitled product'}</span>
        <span className="text-muted-foreground text-xs">#{job.order_number}</span>
        <span className="text-muted-foreground text-xs">{job.colour_label}</span>
        {job.units > 1 ? (
          <span className="font-mono text-xs tabular-nums">×{job.units}</span>
        ) : null}
        <span className="w-56 shrink-0 text-right text-xs">{noteFor(job, blocked)}</span>
      </button>
    </li>
  )
}

/** The right-hand note: why it cannot be picked, or what picking it means. */
function noteFor(job: BatchableJob, blocked: string | null): JSX.Element | null {
  if (blocked !== null) return <span className="text-subtle-foreground">{blocked}</span>
  // Already printed. Where it actually is matters more than that it can be
  // picked: "waiting for QC" is usually the real answer to why the order is
  // still open, and a second plank is a deliberate choice rather than the
  // obvious one.
  if (job.reprint) return <span className="text-warning">{job.finished_stage} — reprints</span>
  if (job.on_bed !== '') {
    return job.bed_locked ? (
      <span className="text-warning">moves off locked {job.on_bed}</span>
    ) : (
      <span className="text-subtle-foreground">on {job.on_bed}</span>
    )
  }
  return null
}

/**
 * Why this job cannot join the bed, or null when it can.
 *
 * Ordered by what the person can do about it. "On hold" is somebody's to
 * clear; the colour is a property of the bed they are building and is fixed by
 * their own first pick; a full bed is neither.
 */
function blockedFor(job: BatchableJob, bed: BedSoFar): string | null {
  if (!job.available) return job.unavailable_reason || 'not ready to print'
  if (bed.key !== '' && job.compatibility_key !== bed.key) {
    return `${job.colour_label || 'another colour'} — this bed is ${bed.colour}`
  }
  // Full means full: a bed with four of five places cannot take a job of two,
  // and offering it only to refuse on create wastes the click.
  if (bed.placesUsed + job.units > bed.unitsPerBed) {
    return `no room — ${bed.placesUsed} of ${bed.unitsPerBed} places used`
  }
  return null
}

/** One order's jobs among the search results. */
interface OrderMatch {
  number: string
  jobs: BatchableJob[]
}

/**
 * The orders whose NUMBER the search names, each with its jobs in the results.
 *
 * Only when the term is in the order number - a product name or job number
 * search is about one plank, and offering a whole order there would be noise.
 * Fulfilled orders included: the backend searches every job, and a shipped
 * order missing a plank is one of the reasons somebody types a number here.
 */
function ordersMatching(jobs: BatchableJob[], query: string): OrderMatch[] {
  const term = query.trim().toLowerCase()
  if (term === '') return []
  const byOrder = new Map<string, BatchableJob[]>()
  for (const job of jobs) {
    if (job.order_number === '' || !job.order_number.toLowerCase().includes(term)) continue
    byOrder.set(job.order_number, [...(byOrder.get(job.order_number) ?? []), job])
  }
  return [...byOrder].map(([number, list]) => ({ number, jobs: list }))
}

interface OrderRowProps {
  order: OrderMatch
  bed: BedSoFar
  onPickOrder: (jobs: BatchableJob[]) => void
}

/**
 * "Add the whole order": every job of it that can go on this bed, in one click.
 *
 * The same rules as picking them one by one - a job with no model, on hold or
 * in another colour still stays off - so the row says how many will actually
 * join, and is disabled when none can.
 */
function OrderRow({ order, bed, onPickOrder }: OrderRowProps): JSX.Element {
  const joining = order.jobs.filter(job => blockedFor(job, bed) === null).length
  const total = order.jobs.length
  return (
    <li className="border-border bg-surface-muted border-b">
      <button
        type="button"
        disabled={joining === 0}
        onClick={() => onPickOrder(order.jobs)}
        className={`flex w-full items-center gap-3 p-2 text-left text-sm ${
          joining === 0 ? 'opacity-50' : 'hover:bg-surface cursor-pointer'
        }`}
      >
        <span className="font-medium">Add the whole order</span>
        <span className="font-mono text-xs tabular-nums">#{order.number}</span>
        <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
          {total} {total === 1 ? 'job' : 'jobs'}
        </span>
        <span className="w-56 shrink-0 text-right text-xs">
          {joining === total
            ? 'all can join this bed'
            : joining === 0
              ? 'none can join this bed'
              : `${joining} of ${total} can join; the rest show why below`}
        </span>
      </button>
    </li>
  )
}
