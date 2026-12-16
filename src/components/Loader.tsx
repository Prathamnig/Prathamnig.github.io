import { useEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'
import { useMotion } from '../lib/motion'
import { webglAvailable } from '../three/webgl'
import styles from './Loader.module.css'

const BLOCKS = 96

type Props = {
  /** Work the page needs before it can show (fonts, images, the first view's code). */
  tasks: Promise<unknown>[]
  onDone: () => void
}

/** First-visit loading screen. Real progress winds a chrome spiral up block by
 * block; the count is eased so even a fast load shows the spiral forming. */
export function Loader({ tasks, onDone }: Props) {
  const { reduced } = useMotion()
  const [pct, setPct] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    let progress = 0
    let finished = 0
    const total = Math.max(1, tasks.length + 1)
    const tick1 = () => {
      finished += 1
      progress = finished / total
    }
    for (const t of tasks) void t.catch(() => undefined).then(tick1)

    // The 3D spiral is one of the things being loaded.
    let scene: { show: (n: number) => void; leave: () => void; dispose: () => void } | null = null
    let cancelled = false
    if (canvas.current && webglAvailable()) {
      const el = canvas.current
      void import('../three/loaderScene')
        .then(({ mountLoaderScene }) => {
          if (!cancelled) scene = mountLoaderScene(el, reduced)
        })
        .catch(() => undefined)
        .finally(tick1)
    } else tick1()

    // Never hold visitors longer than 7 seconds.
    const cap = window.setTimeout(() => (progress = 1), 7000)
    let raf = 0
    let last = performance.now()
    let count = 0
    let exitAt = 0
    let exitTimer = 0
    const rate = reduced ? 4000 : 64 // blocks per second, so it never pops in at once
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      count = Math.min(progress * BLOCKS, count + rate * dt)
      const n = Math.floor(count)
      scene?.show(n)
      setPct(Math.round((n / BLOCKS) * 100))
      if (n >= BLOCKS && !exitAt) exitAt = now + (reduced ? 0 : 420)
      if (exitAt && now >= exitAt) {
        setLeaving(true)
        scene?.leave()
        exitTimer = window.setTimeout(() => done.current(), reduced ? 0 : 720)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      clearTimeout(cap)
      clearTimeout(exitTimer)
      // Let the exit finish drawing before the GPU memory goes.
      window.setTimeout(() => scene?.dispose(), 50)
    }
    // tasks are created once by the parent; reduced only changes the pace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const words = profile.loader.words
  const word = words[Math.min(words.length - 1, Math.floor((pct / 100) * (words.length - 1)))]

  return (
    <div className={styles.loader} data-leaving={leaving ? 'true' : 'false'}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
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
          <span className={styles.pct}>{String(pct).padStart(3, ' ')}</span>
        </p>
      </div>
    </div>
  )
}
