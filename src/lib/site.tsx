import { createContext, useContext } from 'react'
import { profile } from '../content/profile'
import { scrollToTarget } from './smoothScroll'

/** The page's chapters, in order. Used by the menu, search and the footer. */
export const SECTIONS = [
  { id: 'games', label: 'Games' },
  { id: 'index', label: 'Every project' },
  { id: 'craft', label: profile.craft.heading },
  { id: 'experience', label: profile.experience.heading },
  { id: 'about', label: profile.about.heading },
  { id: 'contact', label: 'Contact' },
] as const

export type SectionId = (typeof SECTIONS)[number]['id']

/** Scrolls to a chapter and puts keyboard focus on its heading. */
export function goTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  scrollToTarget(el, el.querySelector<HTMLElement>('h2[tabindex="-1"]'))
}

type Site = {
  /** Opens a project's detail sheet. */
  openProject: (id: string) => void
}

export const SiteContext = createContext<Site>({ openProject: () => {} })
export const useSite = () => useContext(SiteContext)
