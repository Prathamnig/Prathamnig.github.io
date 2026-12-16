import { memo, useEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'
import { useMotion } from '../lib/motion'
import { Marigold } from './Marigold'
import styles from './Loader.module.css'

const FLORETS = 160

type Props = {
  /** Work the page needs before it can show (fonts, images, the first view's code). */
  tasks: Promise<unknown>[]
  onDone: () => void
}

// Drawn once; the loop below switches florets on by touching the DOM
// directly, so React isn't re-rendering 160 shapes every frame.
const Flower = memo(function Flower() {
  return <Marigold count={FLORETS} shown={0} size={320} className={styles.flower} />
})

/** First-visit loading screen. Real progress fills the marigold; the count
 * is eased so even a fast load shows the flower forming. */
export function Loader({ tasks, onDone }: Props) {
  const { reduced } = useMotion()
  const [pct, setPct] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    let progress = 0
    let finished = 0
    const total = Math.max(1, tasks.length)
    for (const t of tasks) {
      // A failed task still counts: the page shows without it.
      void t.catch(() => undefined).then(() => {
        finished += 1
        progress = finished / total
      })
    }
    // Never hold visitors longer than 6 seconds.
    const cap = window.setTimeout(() => (progress = 1), 6000)
    const florets = Array.from(wrap.current?.querySelectorAll<SVGRectElement>('rect') ?? [])

    let raf = 0
    let last = performance.now()
    let count = 0
    let lit = 0
    let exitAt = 0
    let exitTimer = 0
    const rate = reduced ? 4000 : 110 // florets per second, so it never pops in at once
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      count = Math.min(progress * FLORETS, count + rate * dt)
      const n = Math.floor(count)
      while (lit < n) florets[lit++]?.setAttribute('data-on', 'true')
      setPct(Math.round((n / FLORETS) * 100))
      if (n >= FLORETS && !exitAt) exitAt = now + (reduced ? 0 : 280)
      if (exitAt && now >= exitAt) {
        setLeaving(true)
        exitTimer = window.setTimeout(() => done.current(), reduced ? 0 : 620)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(cap)
      clearTimeout(exitTimer)
    }
    // tasks are created once by the parent; reduced only changes the pace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const words = profile.loader.words
  const word = words[Math.min(words.length - 1, Math.floor((pct / 100) * (words.length - 1)))]

  return (
    <div className={styles.loader} data-leaving={leaving ? 'true' : 'false'}>
      <div ref={wrap} className={styles.flowerWrap}>
        <Flower />
      </div>
      <div className={styles.text}>
        <p className={styles.name}>{profile.name}</p>
        <p
          className={styles.status}
          role="progressbar"
          aria-label="Loading the site"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-valuetext={`${word}, ${pct}%`}
        >
          <span>{word}</span>
          <span className={styles.pct}>{pct}%</span>
        </p>
      </div>
    </div>
  )
}
