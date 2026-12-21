import { useEffect, useRef, type ReactNode } from 'react'
import { play } from '../../lib/sound'
import styles from './ui.module.css'

/* Magnetic: when the pointer comes near, the control leans toward it and its
   label leans a little further, so it feels like a physical object with
   depth. It springs back when the pointer leaves. Mouse and pen only; with
   reduced motion it stays still. */

type Props = {
  children: ReactNode
  /** How far it follows the pointer (0 to 1). */
  strength?: number
  className?: string
}

export function Magnetic({ children, strength = 0.32, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const inner = el.firstElementChild as HTMLElement | null
    const label = inner?.querySelector<HTMLElement>('[data-magnetic-label]') ?? null

    // A small critically damped spring per axis.
    const s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }
    let raf = 0
    let last = 0
    let near = false
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016)
      last = now
      const k = 260
      const d = 2 * Math.sqrt(k) * 0.82
      s.vx += (-k * (s.x - s.tx) - d * s.vx) * dt
      s.vy += (-k * (s.y - s.ty) - d * s.vy) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      if (inner) inner.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`
      if (label) label.style.translate = `${(s.x * 0.45).toFixed(2)}px ${(s.y * 0.45).toFixed(2)}px`
      const still = Math.abs(s.x - s.tx) < 0.05 && Math.abs(s.y - s.ty) < 0.05 && Math.abs(s.vx) < 0.05 && Math.abs(s.vy) < 0.05
      raf = still ? 0 : requestAnimationFrame(step)
    }
    const kick = () => {
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(step)
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      // Field reaches a little past the edges.
      const reach = Math.max(r.width, r.height) * 0.5 + 36
      const inside = Math.abs(dx) < r.width / 2 + 36 && Math.abs(dy) < r.height / 2 + 36
      if (inside) {
        if (!near) play('hover')
        near = true
        const falloff = 1 - Math.min(1, Math.hypot(dx, dy) / (reach * 1.6))
        s.tx = dx * strength * (0.6 + falloff * 0.4)
        s.ty = dy * strength * (0.6 + falloff * 0.4)
      } else if (near) {
        near = false
        s.tx = 0
        s.ty = 0
      }
      kick()
    }
    const onLeave = () => {
      near = false
      s.tx = 0
      s.ty = 0
      kick()
    }
    addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      if (inner) inner.style.translate = ''
      if (label) label.style.translate = ''
    }
  }, [strength])

  return (
    <span ref={ref} className={`${styles.magnetic} ${className ?? ''}`}>
      {children}
    </span>
  )
}
