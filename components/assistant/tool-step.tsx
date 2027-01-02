import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import type { JSX } from 'react'

import { cn } from '@/lib/utils'

export interface ToolStepProps {
  toolName: string
  state: string
  input: unknown
  output?: unknown
  errorText?: string
}

function field(input: unknown, key: string): string {
  if (input && typeof input === 'object' && key in input) {
    const value = (input as Record<string, unknown>)[key]
    if (typeof value === 'string' || typeof value === 'number') return String(value)
  }
  return ''
}

/** What a lookup is doing, in the words the floor uses. */
export function describeTool(toolName: string, input: unknown): string {
  const query = field(input, 'query')
  switch (toolName) {
    case 'find_order':
      return `Looking up order ${query}`
    case 'find_job':
      return `Looking up job ${query}`
    case 'find_batch':
      return `Looking up batch ${query}`
    case 'recent_batches':
      return field(input, 'status')
        ? `Listing ${field(input, 'status')} batches`
        : 'Listing recent batches'
    case 'list_machines':
      return 'Checking the printers'
    case 'production_summary':
      return 'Counting open production jobs'
    case 'count_recovery_contacts':
      return `Counting calls and messages, ${field(input, 'from')} to ${field(input, 'to')}`
    case 'abandoned_checkouts':
      return `Reading abandoned checkouts, last ${field(input, 'days')} days`
    case 'recent_orders':
      return `Listing orders, ${field(input, 'from')} to ${field(input, 'to')}`
    case 'orders_with_product':
      return `Finding orders with ${query}`
    case 'list_recovery_contacts':
      return `Listing calls and messages, ${field(input, 'from')} to ${field(input, 'to')}`
    case 'prepare_model_file':
      return `Checking order ${field(input, 'order')} for a 3MF`
    case 'prepare_custom_model_file':
      return field(input, 'order')
        ? `Checking order ${field(input, 'order')} with new values`
        : `Checking ${field(input, 'sku')} with typed values`
    case 'prepare_photo_prints':
      return `Checking the photo prints of ${field(input, 'orders')}`
    case 'model_fields':
      return `Reading the fields of ${field(input, 'sku')}`
    case 'find_registry_product':
      return `Searching the registry for ${query}`
    default:
      return toolName.replaceAll('_', ' ')
  }
}

/**
 * One lookup inside an answer: what it looked up, whether it worked, and -
 * opened - exactly what it found, so a wrong answer can be traced to its data.
 */
export function ToolStep({
  toolName,
  state,
  input,
  output,
  errorText,
}: ToolStepProps): JSX.Element {
  const failed = state === 'output-error'
  const running = !failed && state !== 'output-available'
  const Icon = failed ? CircleAlert : running ? LoaderCircle : CircleCheck
  return (
    <details className="group border-border/70 bg-surface-muted/60 rounded-xl border text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2">
        <Icon
          aria-hidden
          className={cn(
            'size-4 shrink-0',
            failed
              ? 'text-danger'
              : running
                ? 'text-muted-foreground animate-spin'
                : 'text-success',
          )}
        />
        <span className="text-foreground flex-1">{describeTool(toolName, input)}</span>
        <span className="text-muted-foreground text-xs group-open:hidden">Details</span>
      </summary>
      <div className="border-border/70 flex flex-col gap-2 border-t px-3 py-2">
        {failed ? <p className="text-danger">{errorText}</p> : null}
        <pre className="text-muted-foreground max-h-72 overflow-auto font-mono text-xs whitespace-pre-wrap">
          {JSON.stringify(failed ? input : (output ?? input), null, 2)}
        </pre>
      </div>
    </details>
  )
}
