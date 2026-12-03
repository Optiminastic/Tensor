import type { JSX } from 'react'

import type { SearchSelectOption } from '@/hooks/use-search-select'
import { cn } from '@/lib/utils'

interface SearchSelectValueProps {
  selected: SearchSelectOption | undefined
  placeholder: string
  monoLabels: boolean
}

/** What a closed `SearchSelect` shows: the choice on one truncated line. */
export function SearchSelectValue({
  selected,
  placeholder,
  monoLabels,
}: SearchSelectValueProps): JSX.Element {
  if (!selected) {
    return <span className="text-muted-foreground min-w-0 flex-1 truncate">{placeholder}</span>
  }
  const title = selected.detail ? `${selected.label} · ${selected.detail}` : selected.label
  return (
    <span className="min-w-0 flex-1 truncate" title={title}>
      <span className={cn(monoLabels && selected.value !== '' && 'font-mono')}>
        {selected.label}
      </span>
      {selected.detail ? <span className="text-muted-foreground"> · {selected.detail}</span> : null}
    </span>
  )
}
