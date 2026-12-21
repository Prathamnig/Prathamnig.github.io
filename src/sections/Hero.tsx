import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { PlanetPlate } from '../components/Plates'
import { Magnetic } from '../components/ui/Magnetic'
import { ProgressButton, type Report } from '../components/ui/ProgressButton'
import ui from '../components/ui/ui.module.css'
import { profile } from '../content/profile'
import { Decode } from '../lib/Decode'
import { useMotion } from '../lib/motion'
import { goTo } from '../lib/site'
import type { Planet } from '../three/planet'
import { webglAvailable } from '../three/webgl'
import styles from './Hero.module.css'

/* The opening: the intro line set huge over a planet made of parts. The
   planet loads after the first paint; until then its line drawing holds the
   space and hands over when the first 3D frame is ready. Scrolling through
   the (tall) hero takes the planet apart. */

// "I make Roblox games, and the UI, effects..." → headline + the rest.
const comma = profile.intro.indexOf(',')
const head = comma > 0 ? profile.intro.slice(0, comma + 1) : profile.intro
const tail = comma > 0 ? profile.intro.slice(comma + 1).trim() : ''
const headWords = head.split(' ')
const split = Math.ceil(headWords.length / 2)
const lines = [headWords.slice(0, split).join(' '), headWords.slice(split).join(' ')].filter(Boolean)

type Conn = { saveData?: boolean }

function shouldAutoLoad() {
  const conn = (navigator as Navigator & { connection?: Conn }).connection
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const coarse = matchMedia('(pointer: coarse)').matches
  if (conn?.saveData) return false
  if (coarse && memory < 4) return false
  return true
}

export function Hero() {
  const wrap = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const planet = useRef<Planet | null>(null)
  const { paused, reduced } = useMotion()
  const pausedRef = useRef(paused)
  useEffect(() => {
    pausedRef.current = paused
    planet.current?.setPaused(paused)
  }, [paused])

  const [webgl] = useState(webglAvailable)
  const [auto] = useState(shouldAutoLoad)
  const [phase, setPhase] = useState<'waiting' | 'loading' | 'ready' | 'failed'>('waiting')

  const load = useCallback(
    async (report: Report = () => {}) => {
      if (planet.current || !canvas.current) return
      setPhase('loading')
      report(0.06, 'Downloading the 3D engine')
      try {
        const { createPlanet } = await import('../three/planet')
        if (!canvas.current) return
        const lite = matchMedia('(pointer: coarse)').matches || innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4
        const p = await createPlanet(canvas.current, {
          lite,
          reduced,
          paused: pausedRef.current,
          report,
          onContextLost: () => setPhase('failed'),
        })
        planet.current = p
        setPhase('ready')
      } catch (err) {
        setPhase('failed')
        throw err
      }
    },
    [reduced],
  )

  // Load once the page has painted and the browser is idle.
  useEffect(() => {
    if (!webgl || !auto) return
    const start = () => void load().catch(() => undefined)
    const idle = typeof requestIdleCallback === 'function'
    const id = idle ? requestIdleCallback(start, { timeout: 1400 }) : setTimeout(start, 600)
    return () => (idle ? cancelIdleCallback(id) : clearTimeout(id))
  }, [webgl, auto, load])

  useEffect(() => () => planet.current?.dispose(), [])

  // Scroll progress through the hero, the pointer, and on-screen state.
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const r = el.getBoundingClientRect()
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)))
        el.style.setProperty('--hp', p.toFixed(4))
        planet.current?.setScroll(p)
      })
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      planet.current?.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
    }
    const io = new IntersectionObserver(([e]) => planet.current?.setActive(e.isIntersecting))
    io.observe(el)
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('pointermove', onPointer)
    }
  }, [])

  // Make sure a planet that finished loading off screen isn't left running.
  useEffect(() => {
    if (phase !== 'ready' || !wrap.current) return
    const r = wrap.current.getBoundingClientRect()
    planet.current?.setActive(r.bottom > 0 && r.top < innerHeight)
  }, [phase])

  // After loading, the button stays a moment to say so, then leaves.
  const [buttonGone, setButtonGone] = useState(false)
  useEffect(() => {
    if (phase !== 'ready') return
    const t = window.setTimeout(() => setButtonGone(true), 1800)
    return () => clearTimeout(t)
  }, [phase])
  const showButton = webgl && !auto && !buttonGone && phase !== 'failed'

  return (
    <section ref={wrap} id="top" className={styles.hero} data-chapter="dark" aria-labelledby="hero-title" data-phase={phase}>
      <div className={styles.sticky}>
        <div className={styles.stage}>
          <canvas
            ref={canvas}
            className={styles.canvas}
            aria-hidden="true"
            data-ready={phase === 'ready' ? 'true' : 'false'}
          />
          <PlanetPlate className={styles.plate} />
        </div>

        <div className={`page ${styles.inner}`}>
          <h1 id="hero-title" className={styles.title} data-lines="" tabIndex={-1}>
            {lines.map((l, i) => (
              <span key={l} className="line-mask" style={{ '--l': i, '--delay': '250ms' } as CSSProperties}>
                {/* The trailing space keeps the lines apart for screen readers. */}
                <span>{i < lines.length - 1 ? `${l} ` : l}</span>
              </span>
            ))}
          </h1>

          <div className={styles.side}>
            {tail && <Decode as="p" className={styles.lede} text={tail} trigger="mount" delay={700} />}
            <div className={styles.ctas}>
              <Magnetic>
                <a
                  className={ui.btn}
                  href="#games"
                  onClick={(e) => {
                    e.preventDefault()
                    goTo('games')
                  }}
                >
                  <span data-magnetic-label="">See the games</span>
                </a>
              </Magnetic>
              <Magnetic>
                <a
                  className={ui.btnGhost}
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault()
                    goTo('contact')
                  }}
                >
                  <span data-magnetic-label="">Message me</span>
                </a>
              </Magnetic>
            </div>
            {showButton && (
              <ProgressButton label="Load the 3D planet" doneLabel="Planet loaded" task={(report) => load(report)} />
            )}
          </div>

          <p className={styles.cue} aria-hidden={phase !== 'ready'}>
            {phase === 'ready' ? (reduced ? 'Drag the planet to turn it.' : 'Drag the planet. Scroll to take it apart.') : '\u00a0'}
          </p>
        </div>
      </div>
    </section>
  )
}
