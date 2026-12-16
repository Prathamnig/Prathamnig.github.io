import { useEffect, useRef, useState } from 'react'
import { About, CraftList } from '../../components/content/Blocks'
import { Contact } from '../../components/content/Contact'
import { ProjectThumb } from '../../components/content/ProjectThumb'
import { Timeline } from '../../components/content/Timeline'
import { DetailSheet, useDetail } from '../../components/DetailSheet'
import { profile } from '../../content/profile'
import { hashFor } from '../../lib/modes'
import { useMotion } from '../../lib/motion'
import type { FingerId, Gesture } from '../../three/hand'
import { webglAvailable } from '../../three/webgl'
import { projects } from '../../lib/projects'
import styles from './HandView.module.css'

/** Each section is a finger and a gesture. The gestures carry meaning where
 * they can: four fingers up for 4+ years of experience, "call me" for
 * contact, pointing at the projects. */
const SECTIONS: {
  id: string
  finger: FingerId
  label: string
  gesture: Gesture
  gestureName: string
}[] = [
  {
    id: 'about',
    finger: 'thumb',
    label: profile.about.heading,
    gestureName: 'Thumbs up',
    gesture: { extend: [1, 0, 0, 0, 0], spread: [-10, 0, 0, 0, 0], wrist: 34, turn: -28 },
  },
  {
    id: 'projects',
    finger: 'index',
    label: profile.projects.heading,
    gestureName: 'Pointing',
    gesture: { extend: [0.15, 1, 0, 0, 0], spread: [0, 4, 0, 0, 0], wrist: 18, turn: 22 },
  },
  {
    id: 'craft',
    finger: 'middle',
    label: 'Craft',
    gestureName: 'Open hand',
    gesture: { extend: [1, 1, 1, 1, 1], spread: [-8, -10, -3, 5, 13], wrist: -4, turn: -10 },
  },
  {
    id: 'experience',
    finger: 'ring',
    label: profile.experience.heading,
    gestureName: 'Four fingers, for 4+ years',
    gesture: { extend: [0, 1, 1, 1, 1], spread: [0, -3, -1, 1, 3], wrist: 3, turn: 8 },
  },
  {
    id: 'contact',
    finger: 'pinky',
    label: 'Contact',
    gestureName: 'Call me',
    gesture: { extend: [1, 0, 0, 0, 1], spread: [-12, 0, 0, 0, 14], wrist: -16, turn: -18 },
  },
]

export default function HandView() {
  const [index, setIndex] = useState(1)
  const [dir, setDir] = useState<1 | -1>(1)
  const { detail, open, show, close } = useDetail()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const title = useRef<HTMLHeadingElement>(null)
  const section = SECTIONS[index]

  useEffect(() => title.current?.focus({ preventScroll: true }), [])

  // The 3D glove. three.js loads after the page paints.
  const { paused, reduced } = useMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<{ setGesture: (g: Gesture, f: FingerId) => void; setPaused: (p: boolean, r: boolean) => void; dispose: () => void } | null>(null)
  const [webgl, setWebgl] = useState(webglAvailable)
  const latest = useRef({ index, paused, reduced })
  useEffect(() => {
    latest.current = { index, paused, reduced }
  })
  useEffect(() => {
    if (!webgl || !canvas.current) return
    const el = canvas.current
    let cancelled = false
    void import('../../three/handScene').then(({ mountHandScene }) => {
      if (cancelled) return
      const s = SECTIONS[latest.current.index]
      try {
        scene.current = mountHandScene(el, {
          gesture: s.gesture,
          active: s.finger,
          reduced: latest.current.reduced,
          onFinger: (f) => goRef.current(SECTIONS.findIndex((x) => x.finger === f)),
          onContextLost: () => setWebgl(false),
        })
        scene.current.setPaused(latest.current.paused, latest.current.reduced)
      } catch {
        setWebgl(false)
      }
    })
    return () => {
      cancelled = true
      scene.current?.dispose()
      scene.current = null
    }
  }, [webgl])
  useEffect(() => scene.current?.setGesture(section.gesture, section.finger), [section])
  useEffect(() => scene.current?.setPaused(paused, reduced), [paused, reduced])

  const go = (next: number, focus = false) => {
    const n = (next + SECTIONS.length) % SECTIONS.length
    setDir(n > index || (index === SECTIONS.length - 1 && n === 0) ? 1 : -1)
    setIndex(n)
    if (focus) tabs.current[n]?.focus()
  }
  // The scene calls the latest go() when a finger is tapped.
  const goRef = useRef(go)
  useEffect(() => {
    goRef.current = go
  })

  // Arrow keys move between tabs (and open them), Home / End jump.
  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key
    if (k === 'ArrowRight' || k === 'ArrowDown') go(index + 1, true)
    else if (k === 'ArrowLeft' || k === 'ArrowUp') go(index - 1, true)
    else if (k === 'Home') go(0, true)
    else if (k === 'End') go(SECTIONS.length - 1, true)
    else return
    e.preventDefault()
  }

  // Swipe sideways on the panel to change section (vertical scroll still works).
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: React.PointerEvent) => {
    if (e.pointerType !== 'touch') return
    swipe.current = { x: e.clientX, y: e.clientY }
  }
  const onTouchEnd = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(index + (dx < 0 ? 1 : -1))
  }

  return (
    <main id="main" className={styles.view}>
      <header className={styles.top}>
        <h1 ref={title} tabIndex={-1} className={styles.brand}>
          {profile.name}
          <span className="visually-hidden">: dynamic hand view</span>
        </h1>
        <a className={styles.quiet} href={hashFor('classic')}>
          Show as a list
        </a>
      </header>

      <div className={styles.layout}>
        <div className={styles.left}>
          <div className={styles.handStage} aria-hidden="true">
            {webgl ? <canvas ref={canvas} className={styles.handCanvas} /> : <span className={styles.handNote}>{section.gestureName}</span>}
            <span className={styles.fingerLabel}>{section.label}</span>
          </div>
          <p className={styles.gesture} aria-live="polite">
            {section.gestureName}
          </p>
          <div className={styles.tabs} role="tablist" aria-label="Sections" onKeyDown={onKey}>
            {SECTIONS.map((s, i) => (
              <button
                key={s.id}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                id={`tab-${s.id}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-controls={`panel-${s.id}`}
                tabIndex={i === index ? 0 : -1}
                className={styles.tab}
                onClick={() => go(i)}
              >
                {s.label}
              </button>
            ))}
            <span className={styles.thumbIndicator} style={{ '--i': index } as React.CSSProperties} aria-hidden="true" />
          </div>
        </div>

        <div
          key={section.id}
          id={`panel-${section.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${section.id}`}
          tabIndex={0}
          className={styles.panel}
          data-dir={dir}
          onPointerDown={onTouchStart}
          onPointerUp={onTouchEnd}
        >
          <h2 className={styles.panelTitle}>{section.id === 'contact' ? profile.contact.heading : section.label}</h2>
          {section.id === 'about' && <About />}
          {section.id === 'projects' && (
            <>
              <p className={styles.panelIntro}>{profile.projects.intro}</p>
              <ul className={styles.projectList}>
                {projects.map((p) => (
                  <li key={p.id}>
                    <button type="button" className={styles.projectRow} onClick={() => show({ kind: 'project', id: p.id })}>
                      <ProjectThumb project={p} decorative className={styles.projectThumb} />
                      <span className={styles.projectText}>
                        <span className={styles.projectTitle}>{p.title}</span>
                        <span className={styles.projectMeta}>
                          {p.kind === 'web' ? 'Website' : (p.role ?? 'Roblox game')}
                          {p.facts[0] ? `, ${p.facts[0].value} ${p.facts[0].label.toLowerCase()}` : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {section.id === 'craft' && (
            <>
              <p className={styles.panelIntro}>{profile.craft.intro}</p>
              <CraftList />
            </>
          )}
          {section.id === 'experience' && (
            <>
              <p className={styles.panelIntro}>{profile.experience.intro}</p>
              <Timeline />
            </>
          )}
          {section.id === 'contact' && <Contact />}
        </div>
      </div>

      <DetailSheet detail={detail} open={open} onClose={close} />
    </main>
  )
}
