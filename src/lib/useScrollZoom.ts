import { useEffect, useRef } from 'react'

/**
 * Scroll-driven zoom: scales an element from `from` to `to` as the section
 * scrolls through the viewport. Writes a CSS variable so the effect stays
 * in CSS land (no repaints). Respects reduced motion.
 */
export function useScrollZoom<T extends HTMLElement>(
  from = 0.92,
  to = 1,
) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.setProperty('--sz', String(to))
      return
    }

    const onScroll = () => {
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 when the top enters the bottom of the viewport,
      // 1 when the top reaches the top of the viewport.
      const t = Math.max(0, Math.min(1, 1 - rect.top / vh))
      const scale = from + (to - from) * t
      el.style.setProperty('--sz', String(scale))
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [from, to])

  return ref
}
