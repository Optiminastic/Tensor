import type { JSX } from 'react'

interface CustomValuesProps {
  values: Record<string, string>
  changed: string[]
}

/**
 * The values a custom 3MF is made from, so the person checks them before
 * pressing Generate 3MF. A value they asked to change is marked as changed.
 */
export function CustomValues({ values, changed }: CustomValuesProps): JSX.Element {
  const edited = new Set(changed)
  return (
    <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
      {Object.entries(values).map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="text-muted-foreground">{key}</dt>
          <dd className={edited.has(key) ? 'text-foreground font-medium' : 'text-foreground'}>
            {value}
            {edited.has(key) ? (
              <span className="text-muted-foreground ml-2 text-xs">changed</span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}
