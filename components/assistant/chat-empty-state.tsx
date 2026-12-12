import type { JSX } from 'react'

interface ChatEmptyStateProps {
  onPick: (question: string) => void
}

const EXAMPLES = [
  'Which batch is order 117899 in?',
  'Is there an issue with job 110203?',
  'How many Sarvam calls went to abandoned checkouts this week?',
  'Which printers are printing right now, and how long is left?',
]

/** A new chat: what the assistant can answer, as questions to click. */
export function ChatEmptyState({ onPick }: ChatEmptyStateProps): JSX.Element {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-display text-4xl">Ask Tensor</h1>
        <p className="text-muted-foreground text-sm text-pretty">
          It looks things up in Tensor before it answers: orders, production jobs, batches, the
          printers, the registry and the win-back calls. It can only read for now; it cannot change
          anything.
        </p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {EXAMPLES.map(question => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onPick(question)}
              className="border-border bg-surface hover:border-border-strong hover:bg-surface-muted h-full w-full rounded-2xl border px-4 py-3 text-left text-sm transition-colors"
            >
              {question}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
