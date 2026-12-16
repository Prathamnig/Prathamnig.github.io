import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Loader } from './components/Loader'
import { Marigold } from './components/Marigold'
import { Picker } from './components/picker/Picker'
import { Switcher } from './components/Switcher'
import { profile } from './content/profile'
import { asset } from './lib/media'
import { hasSeenIntro, hashFor, markIntroSeen, savedMode, saveMode, viewFromHash, type Mode, type View } from './lib/modes'
import { projects } from './lib/projects'

// Each view is its own chunk, so visitors only download the one they use.
// The zero gravity view pulls in three.js, which nothing else needs.
const importers = {
  gallery: () => import('./modes/gallery/Gallery'),
  hand: () => import('./modes/hand/HandView'),
  space: () => import('./modes/space/SpaceView'),
  classic: () => import('./modes/classic/Classic'),
} satisfies Record<Mode, () => Promise<{ default: React.ComponentType }>>

const views = {
  gallery: lazy(importers.gallery),
  hand: lazy(importers.hand),
  space: lazy(importers.space),
  classic: lazy(importers.classic),
}

function preloadImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => resolve()
    img.src = src
  })
}

export default function App() {
  // Where to start: the address wins, then the last view used, then the picker.
  const [view, setView] = useState<View>(() => viewFromHash() ?? savedMode() ?? 'picker')
  const [lastUsed] = useState(savedMode)
  const [intro, setIntro] = useState(() => !hasSeenIntro())
  const [entrance, setEntrance] = useState(false)

  // Work the loading screen waits for: the display font, the first project
  // pictures and the code for the first view.
  const tasks = useMemo(() => {
    if (!intro) return []
    const list: Promise<unknown>[] = [document.fonts?.ready ?? Promise.resolve()]
    projects
      .filter((p) => p.image)
      .slice(0, 6)
      .forEach((p) => list.push(preloadImage(asset(p.image!))))
    if (view !== 'picker') list.push(importers[view]())
    return list
    // Only for the first paint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the address in step with the view, and remember a picked view.
  useEffect(() => {
    if (viewFromHash() !== view) history.replaceState(null, '', hashFor(view))
    if (view !== 'picker') saveMode(view)
    document.title = view === 'picker' ? profile.pageTitle : `${profile.modes[view].name} | ${profile.name}`
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', view === 'space' ? '#0b1220' : '#e8ecec')
    document.documentElement.dataset.view = view
  }, [view])

  useEffect(() => {
    const onHash = () => {
      const v = viewFromHash()
      if (v) {
        setEntrance(false)
        setView(v)
        window.scrollTo(0, 0)
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const ViewComponent = view === 'picker' ? null : views[view]

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {view === 'picker' ? (
        <Picker lastUsed={lastUsed} entrance={entrance || intro} />
      ) : (
        ViewComponent && (
          <Suspense fallback={<ViewFallback night={view === 'space'} />}>
            <ViewComponent />
          </Suspense>
        )
      )}
      {view !== 'picker' && <Switcher mode={view} tone={view === 'space' ? 'night' : 'day'} />}
      {intro && (
        <Loader
          tasks={tasks}
          onDone={() => {
            markIntroSeen()
            setEntrance(true)
            setIntro(false)
          }}
        />
      )}
    </>
  )
}

/** Shown for the moment a view's code is still downloading. */
function ViewFallback({ night }: { night: boolean }) {
  return (
    <div
      role="status"
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        background: night ? 'var(--void)' : 'var(--porcelain)',
      }}
    >
      <Marigold size={40} />
      <span className="visually-hidden">Loading this view</span>
    </div>
  )
}
