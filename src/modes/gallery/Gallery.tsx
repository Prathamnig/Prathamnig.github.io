import { useEffect, useMemo, useRef, useState } from 'react'
import { DetailSheet, useDetail } from '../../components/DetailSheet'
import { ProjectThumb } from '../../components/content/ProjectThumb'
import { profile } from '../../content/profile'
import { hashFor } from '../../lib/modes'
import { useMotion } from '../../lib/motion'
import { projects } from '../../lib/projects'
import type { GalleryApi } from '../../three/galleryScene'
import { webglAvailable } from '../../three/webgl'
import { buildTiles } from './tiles'
import styles from './Gallery.module.css'

/** Infinite gallery: an endless WebGL wall you drag, scroll or steer with the
 * arrow keys. Every tile is also a button in the index, so keyboard and screen
 * reader users get the same content. */
export default function Gallery() {
  const { paused, reduced } = useMotion()
  const { detail, open, show, close } = useDetail()
  const tiles = useMemo(() => buildTiles(), [])
  const canvas = useRef<HTMLCanvasElement>(null)
  const api = useRef<GalleryApi | null>(null)
  const [webgl, setWebgl] = useState(webglAvailable)
  const [hovered, setHovered] = useState<number | null>(null)
  const [hinted, setHinted] = useState(false)
  const [indexOpen, setIndexOpen] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const motion = useRef({ paused, reduced })

  useEffect(() => title.current?.focus({ preventScroll: true }), [])

  useEffect(() => {
    if (!webgl || !canvas.current) return
    const el = canvas.current
    let cancelled = false
    void (async () => {
      await document.fonts.ready
      const { mountGalleryScene } = await import('../../three/galleryScene')
      if (cancelled) return
      try {
        api.current = mountGalleryScene(el, tiles, {
          onOpen: (i) => {
            const d = tiles[i].open
            if (d) show(d)
          },
          onHover: setHovered,
          onMove: () => setHinted(true),
          onContextLost: () => setWebgl(false),
        })
        api.current.setPaused(motion.current.paused, motion.current.reduced)
      } catch {
        setWebgl(false)
      }
    })()
    return () => {
      cancelled = true
      api.current?.dispose()
      api.current = null
    }
  }, [webgl, tiles, show])

  useEffect(() => {
    motion.current = { paused, reduced }
    api.current?.setPaused(paused, reduced)
  }, [paused, reduced])

  // Arrow keys move the wall one tile at a time (Shift: three).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open || (e.target as HTMLElement).closest('input, textarea, [role="tablist"]')) return
      const step = e.shiftKey ? 3 : 1
      const d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
      if (!d || !api.current) return
      e.preventDefault()
      api.current.nudge(d[0], d[1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const openable = tiles.map((t, i) => ({ t, i })).filter(({ t }) => t.open)

  return (
    <main id="main" className={styles.gallery}>
      {webgl ? (
        <canvas ref={canvas} className="stage" aria-hidden="true" />
      ) : (
        <div className={styles.fallback} role="note">
          <ul className={styles.fallbackGrid}>
            {projects.map((p) => (
              <li key={p.id}>
                <button type="button" className={styles.fallbackItem} onClick={() => show({ kind: 'project', id: p.id })}>
                  <ProjectThumb project={p} decorative />
                  <span>{p.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <header className={styles.top}>
        <h1 ref={title} tabIndex={-1} className={styles.brand}>
          {profile.name}
          <span className="visually-hidden">: games and work, infinite gallery</span>
        </h1>
        <nav className={styles.actions} aria-label="More about me">
          <button type="button" className={styles.chip} onClick={() => show({ kind: 'about' })}>
            About
          </button>
          <button type="button" className={styles.chip} onClick={() => show({ kind: 'contact' })}>
            Contact
          </button>
          <a className={`${styles.chip} ${styles.quiet}`} href={hashFor('classic')}>
            Show as a list
          </a>
        </nav>
      </header>

      {webgl && (
        <>
          <section className={styles.index} data-open={indexOpen ? 'true' : 'false'} aria-labelledby="index-title">
            <button
              type="button"
              id="index-title"
              className={styles.indexToggle}
              aria-expanded={indexOpen}
              aria-controls="gallery-index"
              onClick={() => setIndexOpen(!indexOpen)}
            >
              Index
              <span className={styles.count}>{openable.length}</span>
            </button>
            <ul id="gallery-index" className={styles.indexList}>
              {openable.map(({ t, i }) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className={styles.indexItem}
                    data-active={hovered === i ? 'true' : 'false'}
                    onFocus={() => api.current?.focusTile(i)}
                    onPointerEnter={() => api.current?.focusTile(i)}
                    onClick={() => t.open && show(t.open)}
                  >
                    {t.label}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <p className={styles.hint} data-hidden={hinted ? 'true' : 'false'} aria-hidden="true">
            Drag, scroll or use the arrow keys
          </p>
        </>
      )}

      <DetailSheet detail={detail} open={open} onClose={close} />
    </main>
  )
}
