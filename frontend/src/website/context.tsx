import { createContext, useContext } from 'react'
import type { MenuItem, SiteDoc } from './types'

export interface SiteCtx {
  doc: SiteDoc
  mode: 'public' | 'edit'
  slug?: string
  add: (item: MenuItem) => void
  openOrder: () => void
  openCustom: () => void
  /** in edit mode the cart and links are inert; clicks select sections instead */
}

export const SiteContext = createContext<SiteCtx | null>(null)

export function useSite() {
  const c = useContext(SiteContext)
  if (!c) throw new Error('useSite outside SiteContext')
  return c
}
