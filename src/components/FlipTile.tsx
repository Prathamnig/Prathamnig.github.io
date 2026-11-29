import { useEffect, useRef, useState } from 'react'
import { useMotion } from '../lib/motion'
import styles from './FlipTile.module.css'

const COILS = 11

/** The spiral-bound tile from the reference, flipping through what I make.
 * The old word lifts away like a calendar page, with the next one already
 * underneath, so the tile is never blank. Screen readers get the full list
 * once (in the heading) instead of hearing every flip. */
export function FlipTile({ words }: { words: string[] }) {
  const { paused } = useMotion()
  const [index, setIndex] = useState(0)
  const [leaving, setLeaving] = useState<number | null>(null)
  const [onScreen, setOnScreen] = useState(true)
  const ref = useRef<HTMLSpanElement>(null)
  const current = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (paused || !onScreen || words.length < 2) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      const prev = current.current
      current.current = (prev + 1) % words.length
      setLeaving(prev)
      setIndex(current.current)
    }, 3200)
    return () => window.clearInterval(id)
  }, [paused, onScreen, words.length])

  // Pausing motion settles the tile on its first word.
  useEffect(() => {
    if (!paused) return
    current.current = 0
    setIndex(0)
    setLeaving(null)
  }, [paused])

  return (
    <span ref={ref} className={styles.tile} aria-hidden="true">
      {/* The hard bottom edge is the tile's thickness, on purpose. */}
      <span className={styles.face} data-impeccable-ignore="hard-offset-shadow">
        {/* Every word sits in the same cell so the tile is always as wide as the longest. */}
        {words.map((w, i) => (
          <span
            key={w}
            className={styles.word}
            data-state={i === index ? 'shown' : i === leaving ? 'leaving' : 'off'}
            onAnimationEnd={() => setLeaving((l) => (l === i ? null : l))}
          >
            {w}
          </span>
        ))}
      </span>
      <span className={styles.coils}>
        {Array.from({ length: COILS }, (_, i) => (
          <svg key={i} viewBox="0 0 10 24" className={styles.coil}>
            <ellipse cx="5" cy="20.6" rx="1.9" ry="1.4" className={styles.hole} />
            <path d="M5 20.6c-2.4 0-3.4-2.2-3.4-5.2V6.4C1.6 3.2 2.8 1 5 1s3.4 2.1 3.4 5.2" />
          </svg>
        ))}
      </span>
    </span>
  )
}
