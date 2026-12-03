'use client'

import * as PopoverPrimitive from '@radix-ui/react-popover'
import { ChevronDown, Search } from 'lucide-react'
import { type JSX, useId } from 'react'

import { SearchSelectList } from '@/components/ui/search-select-list'
import { SearchSelectValue } from '@/components/ui/search-select-value'
import { type SearchSelectOption, useSearchSelect } from '@/hooks/use-search-select'
import { cn } from '@/lib/utils'

export type { SearchSelectOption } from '@/hooks/use-search-select'

export interface SearchSelectProps {
  value: string
  onChange: (value: string) => void
  options: SearchSelectOption[]
  id?: string
  disabled?: boolean
  /** Shown on the button when the value matches no option. */
  placeholder?: string
  searchPlaceholder?: string
  /** Mono labels, for file keys and other identifiers. */
  monoLabels?: boolean
  className?: string
}

const TRIGGER = cn(
  'border-border bg-surface text-foreground flex h-10 w-full min-w-0 items-center gap-2 rounded-xl border pr-2.5 pl-3 text-left text-sm shadow-xs transition-colors',
  'hover:border-border-strong focus-visible:border-foreground focus-visible:ring-ring/15 focus-visible:ring-2 focus-visible:outline-none',
  'data-[state=open]:border-foreground disabled:cursor-not-allowed disabled:opacity-50',
)

/**
 * A select with a search box and a scrolling list of fixed height, drawn in
 * Tensor's own surface instead of the operating system's menu.
 *
 * For long lists - every design file in the shop - where a native select runs
 * off the screen and cannot be searched. Short fixed choices keep `Select`.
 * The list is as wide as its button; long names truncate, full on hover.
 */
export function SearchSelect(props: SearchSelectProps): JSX.Element {
  const { value, options, disabled, monoLabels = false, placeholder = 'Choose…' } = props
  const state = useSearchSelect({ value, options, onChange: props.onChange })
  const listId = useId()
  const { shown, active } = state
  return (
    <PopoverPrimitive.Root open={state.open} onOpenChange={state.setOpen}>
      <PopoverPrimitive.Trigger
        id={props.id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        className={cn(TRIGGER, props.className)}
      >
        <SearchSelectValue
          selected={options.find(o => o.value === value)}
          placeholder={placeholder}
          monoLabels={monoLabels}
        />
        <ChevronDown aria-hidden className="text-muted-foreground size-4 shrink-0" />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="border-border bg-surface z-50 flex w-[var(--radix-popover-trigger-width)] min-w-64 flex-col overflow-hidden rounded-xl border shadow-md outline-none"
        >
          <div className="border-border flex items-center gap-2 border-b px-3">
            <Search aria-hidden className="text-muted-foreground size-4 shrink-0" />
            <input
              type="text"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined}
              aria-autocomplete="list"
              value={state.query}
              placeholder={props.searchPlaceholder ?? 'Search…'}
              onChange={e => {
                state.setQuery(e.target.value)
                state.setActive(0)
              }}
              onKeyDown={state.onKeyDown}
              className="text-foreground placeholder:text-subtle-foreground h-10 w-full min-w-0 bg-transparent text-sm outline-none"
            />
          </div>
          <SearchSelectList id={listId} value={value} state={state} monoLabels={monoLabels} />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
