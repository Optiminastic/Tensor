'use client'

import { type KeyboardEvent, type RefObject, useEffect, useMemo, useRef, useState } from 'react'

export interface SearchSelectOption {
  value: string
  /** The name, matched by the search and shown first. */
  label: string
  /** Secondary facts (version, kind), shown smaller and also searched. */
  detail?: string
}

interface UseSearchSelectOptions {
  value: string
  options: SearchSelectOption[]
  onChange: (value: string) => void
}

export interface SearchSelectState {
  open: boolean
  setOpen: (open: boolean) => void
  query: string
  setQuery: (query: string) => void
  active: number
  setActive: (index: number) => void
  shown: SearchSelectOption[]
  listRef: RefObject<HTMLUListElement | null>
  choose: (option: SearchSelectOption | undefined) => void
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void
}

/** Every word typed must appear in the option's name or its details. */
export function filterOptions(options: SearchSelectOption[], query: string): SearchSelectOption[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return options
  return options.filter(o => {
    const text = `${o.label} ${o.detail ?? ''}`.toLowerCase()
    return words.every(w => text.includes(w))
  })
}

/** Where the arrow keys move the highlighted row, or undefined for other keys. */
function nextIndex(key: string, current: number, count: number): number | undefined {
  if (key === 'ArrowDown') return Math.min(current + 1, count - 1)
  if (key === 'ArrowUp') return Math.max(current - 1, 0)
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return undefined
}

/**
 * The state behind `SearchSelect`: the open list, the search, the highlighted
 * row and the keys that move it. Opening starts on the chosen option.
 */
export function useSearchSelect({
  value,
  options,
  onChange,
}: UseSearchSelectOptions): SearchSelectState {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)
  const shown = useMemo(() => filterOptions(options, query), [options, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(
      Math.max(
        0,
        options.findIndex(o => o.value === value),
      ),
    )
  }, [open, options, value])

  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [active, open, shown])

  function choose(option: SearchSelectOption | undefined): void {
    if (!option) return
    setOpen(false)
    if (option.value !== value) onChange(option.value)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === 'Enter') {
      e.preventDefault()
      choose(shown[active])
      return
    }
    const next = nextIndex(e.key, active, shown.length)
    if (next === undefined) return
    e.preventDefault()
    setActive(next)
  }

  return { open, setOpen, query, setQuery, active, setActive, shown, listRef, choose, onKeyDown }
}
