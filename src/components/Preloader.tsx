import { useEffect, useState } from 'react'
import { profile } from '../content/profile'
import { asset } from '../lib/media'
import styles from './Preloader.module.css'

const MIN_MS = 1300 // never shorter than this, so the count reads
const MAX_MS = 3200 // never longer than this, even on a slow connection

/** Marks the intro as finished. The hero waits for this to play its entrance. */
function finishIntro() {
  document.documentElement.dataset.intro = 'done'
}

/**
 * Loading screen: a counter that follows real loading (fonts and the
 * portrait), a cycling status line, then the panel lifts away to reveal
 * the hero. Skipped with reduced motion. Decorative for screen readers: the
 * page text underneath is already there.
 */
export function Preloader() {
  const [skip] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [progress, setProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [gone, setGone] = useState(skip)

  useEffect(() => {
    if (skip) {
      finishIntro()
      return
    }
    document.documentElement.dataset.intro = 'loading'
    let loaded = 0
    const tasks = 2
    const done = () => {
      loaded++
    }
    document.fonts?.ready.then(done, done)
    const img = new Image()
    img.onload = img.onerror = done
    img.src = asset(profile.photo.cutout)

    const start = performance.now()
    let shown = 0
    let raf = 0
    let leaveTimer = 0
    let last = start
    const tick = (now: number) => {
      const t = now - start
      const dt = Math.min(1, (now - last) / 1000)
      last = now
      // Real progress caps where we are; time moves the number smoothly.
      const real = t > MAX_MS ? 1 : loaded / tasks
      const timeCap = Math.min(1, t / MIN_MS)
      // Hold at 85% until the fonts and the photo are in.
      const target = real === 1 ? timeCap : Math.min(timeCap, 0.85)
      shown = Math.min(target, shown + dt * 1.1)
      const pct = Math.round(shown * 100)
      setProgress(pct)
      if (pct < 100) {
        raf = requestAnimationFrame(tick)
      } else {
        window.clearTimeout(safety)
        setLeaving(true)
        finishIntro()
        leaveTimer = window.setTimeout(() => setGone(true), 1100)
      }
    }
    raf = requestAnimationFrame(tick)
    // Safety net for throttled tabs (animation frames can nearly stop in a
    // background tab): lift the screen anyway.
    const safety = window.setTimeout(() => {
      cancelAnimationFrame(raf)
      setProgress(100)
      setLeaving(true)
      finishIntro()
      leaveTimer = window.setTimeout(() => setGone(true), 1100)
    }, MAX_MS + 800)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(leaveTimer)
      window.clearTimeout(safety)
    }
  }, [skip])

  if (gone) return null

  const words = profile.loader.words
  const word = words[Math.min(words.length - 1, Math.floor((progress / 100) * (words.length - 1) + 0.0001))]

  return (
    <div className={styles.overlay} data-leaving={leaving ? 'true' : 'false'} aria-hidden="true">
      <div className={styles.top}>
        <span className={styles.logo}>
          {profile.logo}
          <span className={styles.dot} />
        </span>
        <span className={styles.word} key={word}>
          {word}
        </span>
      </div>

      <div className={styles.bottom}>
        <span className={styles.counter}>
          {String(progress).padStart(3, '0')}
        </span>
        <span className={styles.studs}>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={styles.stud} data-on={progress >= (i + 1) * 10 ? 'true' : 'false'} />
          ))}
        </span>
      </div>

      <div className={styles.bar}>
        <div className={styles.fill} style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
    </div>
  )
}
