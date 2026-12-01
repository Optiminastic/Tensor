'use client'

import { createContext, useContext, type JSX, type ReactNode } from 'react'

/** An uploaded design a SKU can print from as it is, with nothing personalised. */
export interface ReadyModel {
  id: string
  name: string
  /** The SKU the design was uploaded for, when it was given one. */
  sku: string | null
}

/**
 * The brand's uploaded designs (the Designs page), for the registry rows that
 * choose what a SKU prints from.
 *
 * A context for the same reason as DesignTemplatesContext beside it: the only
 * reader is a row three components below the page that loads the list.
 * Empty without a provider, which reads as "no uploaded designs" - true, and
 * not worth crashing a row over.
 */
const DesignModelsContext = createContext<ReadyModel[]>([])

export function DesignModelsProvider({
  models,
  children,
}: {
  models: ReadyModel[]
  children: ReactNode
}): JSX.Element {
  return <DesignModelsContext.Provider value={models}>{children}</DesignModelsContext.Provider>
}

/** The uploaded designs a SKU can be pointed at. */
export function useDesignModels(): ReadyModel[] {
  return useContext(DesignModelsContext)
}
