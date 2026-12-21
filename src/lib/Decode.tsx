import { useEffect, useRef, type ElementType } from 'react'
import styles from './Decode.module.css'

/* Text that assembles itself, the way a Roblox build does: each letter's
   place is first held by a small block (a part), then flickers through a
   couple of letters, then settles. Left to right with a little jitter, so it
   reads as a wave rather than noise.

   Layout never moves: every letter is already in place at its final width
   and only painted over while it decodes. Screen readers get the plain text
   straight away. With reduced motion the text simply appears. */

const POOL = 'ABCDEFGHKMNPRSTUVWXYZ0123456789'

type Props = {
  text: string
  as?: ElementType
  className?: string
  id?: string
  /** Start when scrolled into view (default) or as soon as it mounts. */
  trigger?: 'view' | 'mount'
  /** Milliseconds before it starts. */
  delay?: number
  /** Extra props for the element (tabIndex on headings, for example). */
  tabIndex?: number
}

export function Decode({ text, as: Tag = 'span', className, id, trigger = 'view', delay = 0, tabIndex }: Props) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const chars = Array.from(el.querySelectorAll<HTMLElement>('[data-c]'))
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || chars.length === 0) {
      chars.forEach((c) => delete c.dataset.s)
      return
    }
    chars.forEach((c) => (c.dataset.s = 'h'))

    const n = chars.length
    const spread = Math.min(900, 260 + n * 24)
    const plan = chars.map((_, i) => {
      const base = (i / Math.max(1, n - 1)) * spread
      const jitter = Math.random() * 140
      return { show: base * 0.45 + jitter * 0.4, flick: base + jitter + 160, done: base + jitter + 360 }
    })

    let raf = 0
    let start = 0
    let lastSwap = 0
    let io: IntersectionObserver | undefined
    const tick = (now: number) => {
      if (!start) start = now + delay
      const t = now - start
      const swap = now - lastSwap > 55
      if (swap) lastSwap = now
      let left = 0
      for (let i = 0; i < n; i++) {
        const c = chars[i]
        const p = plan[i]
        if (t < p.show) {
          left++
          continue
        }
        if (t < p.flick) {
          if (c.dataset.s !== 'b') {
            c.dataset.s = 'b'
            c.dataset.q = String(i % 4)
          }
          left++
        } else if (t < p.done) {
          if (c.dataset.s !== 'g' || swap) {
            c.dataset.s = 'g'
            c.dataset.g = POOL[(Math.random() * POOL.length) | 0]
          }
          left++
        } else if (c.dataset.s) {
          delete c.dataset.s
        }
      }
      if (left > 0) raf = requestAnimationFrame(tick)
    }
    const go = () => (raf = requestAnimationFrame(tick))

    if (trigger === 'mount') go()
    else {
      io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            io?.disconnect()
            go()
          }
        },
        { threshold: 0.3 },
      )
      io.observe(el)
    }
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
      chars.forEach((c) => delete c.dataset.s)
    }
  }, [text, trigger, delay])

  const words = text.split(' ')
  return (
    <Tag ref={ref} className={`${styles.decode} ${className ?? ''}`} id={id} tabIndex={tabIndex}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {words.map((w, wi) => (
          <span key={wi}>
            <span className={styles.word}>
              {Array.from(w).map((ch, ci) => (
                <span key={ci} className={styles.ch} data-c="">
                  {ch}
                </span>
              ))}
            </span>
            {wi < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </Tag>
  )
}
