'use client'

import { Check } from 'lucide-react'
import type { JSX } from 'react'

import type { SearchSelectState } from '@/hooks/use-search-select'
import { cn } from '@/lib/utils'

interface SearchSelectListProps {
  id: string
  value: string
  state: SearchSelectState
  monoLabels: boolean
}

/**
 * The scrolling list of a `SearchSelect`: a fixed height, so a shop with a
 * hundred design files still opens a box the same size as one with five.
 */
export function SearchSelectList({
  id,
  value,
  state,
  monoLabels,
}: SearchSelectListProps): JSX.Element {
  const { shown, active, setActive, choose, listRef, query } = state
  return (
    <ul
      ref={listRef}
      id={id}
      role="listbox"
      className="max-h-72 overflow-y-auto overscroll-contain p-1"
    >
      {shown.length === 0 ? (
        <li className="text-muted-foreground px-3 py-6 text-center text-sm">
          Nothing matches “{query.trim()}”.
        </li>
      ) : (
        shown.map((option, i) => {
          const isSelected = option.value === value
          return (
            <li
              key={option.value === '' ? '__none' : option.value}
              id={`${id}-${i}`}
              data-index={i}
              role="option"
              aria-selected={isSelected}
              title={option.detail ? `${option.label} · ${option.detail}` : option.label}
              onMouseMove={() => setActive(i)}
              onMouseDown={e => e.preventDefault()}
              onClick={() => choose(option)}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm',
                i === active && 'bg-surface-muted',
                isSelected && 'font-medium',
              )}
            >
              <Check aria-hidden className={cn('size-4 shrink-0', !isSelected && 'opacity-0')} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={cn('truncate', monoLabels && option.value !== '' && 'font-mono')}>
                  {option.label}
                </span>
                {option.detail ? (
                  <span className="text-muted-foreground truncate text-xs font-normal">
                    {option.detail}
                  </span>
                ) : null}
              </span>
            </li>
          )
        })
      )}
    </ul>
  )
}
