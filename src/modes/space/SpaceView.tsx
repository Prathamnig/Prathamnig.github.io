import { useEffect, useRef, useState } from 'react'
import { DetailSheet, useDetail } from '../../components/DetailSheet'
import { ProjectThumb } from '../../components/content/ProjectThumb'
import { Marigold } from '../../components/Marigold'
import { Sheet } from '../../components/Sheet'
import { profile } from '../../content/profile'
import { asset } from '../../lib/media'
import { hashFor } from '../../lib/modes'
import { useMotion } from '../../lib/motion'
import { findProject, projects } from '../../lib/projects'
import type { SceneApi } from './scene'
import { webglAvailable } from './webgl'
import styles from './SpaceView.module.css'

const cards = projects.map((p) => ({
  id: p.id,
  title: p.title,
  meta: p.kind === 'web' ? 'Website' : (p.role ?? 'Roblox game'),
  image: p.image ? asset(p.image) : undefined,
}))

/** Zero gravity: the 3D scene, with everything also reachable as plain
 * buttons (the project list, About, Experience, Contact). */
export default function SpaceView() {
  const { paused, reduced } = useMotion()
  const { detail, open, show, close } = useDetail()
  const canvas = useRef<HTMLCanvasElement>(null)
  const api = useRef<SceneApi | null>(null)
  const [webgl, setWebgl] = useState(webglAvailable)
  const [hovered, setHovered] = useState<string | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [touched, setTouched] = useState(false)
  const [ready, setReady] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  // Latest motion settings, read when the scene starts.
  const motion = useRef({ paused, reduced })
  useEffect(() => {
    motion.current = { paused, reduced }
    api.current?.setPaused(paused, reduced)
  }, [paused, reduced])

  useEffect(() => title.current?.focus({ preventScroll: true }), [])

  // The list and buttons paint first; three.js (the big download) loads
  // once the browser is idle, then the scene starts.
  useEffect(() => {
    if (!webgl || !canvas.current) return
    const el = canvas.current
    let cancelled = false
    const start = async () => {
      try {
        const { createScene } = await import('./scene')
        if (cancelled) return
        api.current = createScene({
          canvas: el,
          cards,
          modelUrl: profile.space.characterModel ? asset(profile.space.characterModel) : undefined,
          onHover: (id) => {
            setHovered(id)
            if (id) setTouched(true)
          },
          onSelect: (id) => show({ kind: 'project', id }),
          onContextLost: () => setWebgl(false),
        })
        api.current.setPaused(motion.current.paused, motion.current.reduced)
        setReady(true)
      } catch {
        if (!cancelled) setWebgl(false)
      }
    }
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 120))
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout
    const handle = idle(() => void start(), { timeout: 1500 })
    return () => {
      cancelled = true
      cancelIdle(handle)
      api.current?.dispose()
      api.current = null
    }
  }, [webgl, show])

  const hoveredProject = hovered ? findProject(hovered) : undefined

  const list = (onPick?: () => void) => (
    <ul className={styles.list}>
      {projects.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            className={styles.item}
            data-active={hovered === p.id ? 'true' : 'false'}
            onPointerEnter={() => api.current?.focus(p.id)}
            onPointerLeave={() => api.current?.focus(null)}
            onFocus={() => api.current?.focus(p.id)}
            onBlur={() => api.current?.focus(null)}
            onClick={() => {
              onPick?.()
              show({ kind: 'project', id: p.id })
            }}
          >
            <ProjectThumb project={p} decorative className={styles.itemThumb} />
            <span className={styles.itemText}>
              <span className={styles.itemTitle}>{p.title}</span>
              <span className={styles.itemMeta}>{p.kind === 'web' ? 'Website' : (p.role ?? 'Roblox game')}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <main id="main" className={styles.space} data-night="">
      {webgl ? (
        <>
          <canvas ref={canvas} className={styles.canvas} data-ready={ready ? 'true' : 'false'} aria-hidden="true" onPointerDown={() => setTouched(true)} />
          {!ready && (
            <div className={styles.starting} aria-hidden="true">
              <Marigold size={36} />
            </div>
          )}
        </>
      ) : (
        <div className={styles.fallback} role="note">
          <p className={styles.fallbackTitle}>The 3D scene couldn't start in this browser.</p>
          <p>Everything is still here: pick a project from the list, or try the classic view.</p>
          <a className={styles.chip} href={hashFor('classic')}>
            Open the classic view
          </a>
        </div>
      )}

      <header className={styles.top}>
        <h1 ref={title} tabIndex={-1} className={styles.brand}>
          <Marigold size={22} />
          {profile.name}
          <span className="visually-hidden">: zero gravity view, with {profile.space.characterName} and my projects in orbit</span>
        </h1>
        <nav className={styles.actions} aria-label="More about me">
          <button type="button" className={styles.chip} onClick={() => show({ kind: 'about' })}>
            About
          </button>
          <button type="button" className={styles.chip} onClick={() => show({ kind: 'experience' })}>
            Experience
          </button>
          <button type="button" className={styles.chip} onClick={() => show({ kind: 'contact' })}>
            Contact
          </button>
        </nav>
      </header>

      {/* Wide screens: the project list sits on the left. */}
      <section className={styles.panel} aria-labelledby="orbit-title" data-fallback={webgl ? 'false' : 'true'}>
        <h2 id="orbit-title" className={styles.panelTitle}>
          In orbit
          <span className={styles.count}>{projects.length}</span>
        </h2>
        {list()}
      </section>

      {/* Phones: the list opens as a sheet. */}
      <button type="button" className={`${styles.chip} ${styles.listButton}`} onClick={() => setListOpen(true)}>
        Projects in orbit
        <span className={styles.count}>{projects.length}</span>
      </button>
      <Sheet open={listOpen} onClose={() => setListOpen(false)} title="Projects in orbit" tone="night">
        {list(() => setListOpen(false))}
      </Sheet>

      {webgl && (
        <p className={styles.caption} aria-hidden="true" data-show={hoveredProject || !touched ? 'true' : 'false'}>
          {hoveredProject ? `${hoveredProject.title}. Tap or click again to open.` : 'Drag to spin the orbit. Tap a card to open it.'}
        </p>
      )}

      <DetailSheet detail={detail} open={open} onClose={close} tone="night" />
    </main>
  )
}
