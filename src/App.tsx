import { useCallback, useEffect, useMemo, useState } from 'react'
import { Nav } from './components/Nav'
import { ProjectSheet } from './components/ProjectSheet'
import { profile } from './content/profile'
import { startScrollEffects } from './lib/scrollEffects'
import { SiteContext } from './lib/site'
import { startSmoothScroll } from './lib/smoothScroll'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Crafts } from './sections/Crafts'
import { Experience } from './sections/Experience'
import { Games } from './sections/Games'
import { Hero } from './sections/Hero'
import { ProjectIndex } from './sections/ProjectIndex'

/* One page, in chapters: space (the planet and the games), then regolith
   (crafts, experience, about), then space again to say hi.

   Addresses from the old four-view site (#/gallery, #/hand, #/space,
   #/classic, #/) still land here, at the top. A #project-<id> address opens
   that project's details, so a single game can be linked to. */

const LEGACY = /^#\/(gallery|hand|space|classic|picker)?\/?$/

export default function App() {
  const [sheet, setSheet] = useState<{ id: string | null; open: boolean }>({ id: null, open: false })

  const openProject = useCallback((id: string) => {
    setSheet({ id, open: true })
    history.replaceState(null, '', `#${id}`)
  }, [])
  const closeProject = useCallback(() => {
    setSheet((s) => ({ ...s, open: false }))
    history.replaceState(null, '', location.pathname + location.search)
  }, [])
  const site = useMemo(() => ({ openProject }), [openProject])

  useEffect(() => {
    const main = document.getElementById('main')!
    const stopEffects = startScrollEffects(main)
    const stopScroll = startSmoothScroll()
    return () => {
      stopEffects()
      stopScroll()
    }
  }, [])

  // Old view addresses → the top of this page; #game-… → open that project.
  useEffect(() => {
    const route = () => {
      const h = location.hash
      if (LEGACY.test(h)) {
        history.replaceState(null, '', location.pathname + location.search)
        return
      }
      const id = h.slice(1)
      if (/^(game-\d+|portfolio)$/.test(id)) setSheet({ id, open: true })
    }
    route()
    addEventListener('hashchange', route)
    return () => removeEventListener('hashchange', route)
  }, [])

  useEffect(() => {
    document.title = profile.pageTitle
  }, [])

  return (
    <SiteContext value={site}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Games />
        <ProjectIndex />
        <Crafts />
        <Experience />
        <About />
        <Contact />
      </main>
      <ProjectSheet id={sheet.id} open={sheet.open} onClose={closeProject} />
    </SiteContext>
  )
}
