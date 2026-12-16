import { useEffect, useRef, useState } from 'react'
import { About, CraftList } from '../../components/content/Blocks'
import { Contact } from '../../components/content/Contact'
import { ProjectThumb } from '../../components/content/ProjectThumb'
import { Timeline } from '../../components/content/Timeline'
import { DetailSheet, useDetail } from '../../components/DetailSheet'
import { Marigold } from '../../components/Marigold'
import { profile } from '../../content/profile'
import { hashFor } from '../../lib/modes'
import { projects } from '../../lib/projects'
import { FINGERS, Hand, type FingerId, type Gesture } from './Hand'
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
    gesture: { extend: [1, 0, 0, 0, 0], spread: [-14, 0, 0, 0, 0], wrist: 30 },
  },
  {
    id: 'projects',
    finger: 'index',
    label: profile.projects.heading,
    gestureName: 'Pointing',
    gesture: { extend: [0.1, 1, 0, 0, 0], spread: [0, 4, 0, 0, 0], wrist: 16 },
  },
  {
    id: 'craft',
    finger: 'middle',
    label: 'Craft',
    gestureName: 'Open hand',
    gesture: { extend: [1, 1, 1, 1, 1], spread: [-6, -9, -3, 4, 11], wrist: 0 },
  },
  {
    id: 'experience',
    finger: 'ring',
    label: profile.experience.heading,
    gestureName: 'Four fingers, for 4+ years',
    gesture: { extend: [0, 1, 1, 1, 1], spread: [0, -3, -1, 1, 3], wrist: 3 },
  },
  {
    id: 'contact',
    finger: 'pinky',
    label: 'Contact',
    gestureName: 'Call me',
    gesture: { extend: [1, 0, 0, 0, 1], spread: [-8, 0, 0, 0, 10], wrist: -14 },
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

  const go = (next: number, focus = false) => {
    const n = (next + SECTIONS.length) % SECTIONS.length
    setDir(n > index || (index === SECTIONS.length - 1 && n === 0) ? 1 : -1)
    setIndex(n)
    if (focus) tabs.current[n]?.focus()
  }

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

  const labels = Object.fromEntries(SECTIONS.map((s) => [s.finger, s.label])) as Record<FingerId, string>

  return (
    <main id="main" className={styles.view}>
      <header className={styles.top}>
        <h1 ref={title} tabIndex={-1} className={styles.brand}>
          <Marigold size={22} />
          {profile.name}
          <span className="visually-hidden">: dynamic hand view</span>
        </h1>
        <a className={styles.quiet} href={hashFor('classic')}>
          Show as a list
        </a>
      </header>

      <div className={styles.layout}>
        <div className={styles.left}>
          <Hand
            gesture={section.gesture}
            activeFinger={section.finger}
            labels={labels}
            onFinger={(f) => go(FINGERS.indexOf(f) >= 0 ? SECTIONS.findIndex((s) => s.finger === f) : index)}
          />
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
