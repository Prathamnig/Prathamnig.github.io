import { useEffect, useRef } from 'react'

/**
 * A lightweight scroll-parallax hook. Writes --px (pixels to translate Y)
 * on the element. The speed factor controls how fast the element moves
 * relative to scroll: 0.1 = subtle float, 0.5 = strong drift.
 */
export function useParallax<T extends HTMLElement>(speed = 0.15) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.setProperty('--px', '0')
      return
    }

    const onScroll = () => {
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      const center = rect.top + rect.height / 2
      const offset = (center - vh / 2) * speed
      el.style.setProperty('--px', `${offset}px`)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [speed])

  return ref
}
