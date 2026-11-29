import { useEffect, useState } from 'react'
import { profile } from '../content/profile'
import styles from './Preloader.module.css'

/**
 * Brief, cinematic Eventide-style entrance sequence:
 * Counts 00 -> 100 over ~0.95s while the 3D black hole initializes behind it,
 * then parts smoothly upward to reveal the hero. Respects reduced-motion.
 */
export function Preloader() {
  const [progress, setProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [done, setDone] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (done) return

    let raf = 0
    const start = performance.now()
    const duration = 900

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      // Ease out cubic for snappy, organic counter
      const eased = 1 - Math.pow(1 - t, 3)
      setProgress(Math.round(eased * 100))

      if (t < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        setLeaving(true)
      }
    }

    raf = requestAnimationFrame(tick)
    const finishTimer = window.setTimeout(() => setDone(true), duration + 650)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(finishTimer)
    }
  }, [done])

  if (done) return null

  return (
    <div className={styles.overlay} data-leaving={leaving ? 'true' : 'false'} aria-hidden="true">
      <div className={styles.center}>
        <span className={styles.ring} />
        <div className={styles.meta}>
          <span className={styles.brand}>{profile.name}</span>
          <span className={styles.counter}>{String(progress).padStart(2, '0')}%</span>
        </div>
        <div className={styles.bar}>
          <div className={styles.fill} style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
      </div>
    </div>
  )
}
