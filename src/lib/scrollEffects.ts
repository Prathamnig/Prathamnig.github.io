/* Everything that reacts to scrolling, driven by two observers and one
   animation frame per scroll, never by per-element listeners:

   [data-reveal], [data-lines]  get data-in="true" the first time they enter
   [data-chapter="dark|light"]  sets <html data-tone> while it fills the middle of the screen
   [data-depth="0.15"]          drifts against the scroll (depth parallax), only while visible
   [data-progress]              gets --p from 0 to 1 as it passes through the screen

   New elements (a filtered list, a sheet) are picked up automatically. */

const THEME = { dark: '#000000', light: '#d5d6d2' } as const

export function startScrollEffects(root: HTMLElement): () => void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const seen = new WeakSet<Element>()
  const visible = new Set<HTMLElement>()

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        ;(e.target as HTMLElement).dataset.in = 'true'
        reveal.unobserve(e.target)
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  )

  const meta = document.querySelector('meta[name="theme-color"]')
  const chapters = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const tone = (e.target as HTMLElement).dataset.chapter === 'light' ? 'light' : 'dark'
        if (document.documentElement.dataset.tone !== tone) {
          document.documentElement.dataset.tone = tone
          meta?.setAttribute('content', THEME[tone])
        }
      }
    },
    { rootMargin: '-50% 0px -50% 0px' },
  )

  const moving = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement
        if (e.isIntersecting) visible.add(el)
        else visible.delete(el)
      }
      schedule()
    },
    { rootMargin: '20% 0px 20% 0px' },
  )

  let raf = 0
  const update = () => {
    raf = 0
    const vh = innerHeight
    for (const el of visible) {
      const r = el.getBoundingClientRect()
      if (el.dataset.depth !== undefined && !reduced) {
        const depth = parseFloat(el.dataset.depth) || 0
        const offset = (r.top + r.height / 2 - vh / 2) * depth
        el.style.translate = `0 ${offset.toFixed(1)}px`
      }
      if (el.dataset.progress !== undefined) {
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)))
        el.style.setProperty('--p', p.toFixed(4))
      }
    }
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(update)
  }

  const scan = () => {
    root.querySelectorAll<HTMLElement>('[data-reveal], [data-lines], [data-chapter], [data-depth], [data-progress]').forEach((el) => {
      if (seen.has(el)) return
      seen.add(el)
      if (el.matches('[data-reveal], [data-lines]')) {
        if (reduced) el.dataset.in = 'true'
        else reveal.observe(el)
      }
      if (el.dataset.chapter) chapters.observe(el)
      if (el.dataset.depth !== undefined || el.dataset.progress !== undefined) moving.observe(el)
    })
  }

  let pending = 0
  const mo = new MutationObserver(() => {
    if (!pending) pending = requestAnimationFrame(() => ((pending = 0), scan()))
  })

  document.documentElement.classList.add('js')
  scan()
  mo.observe(root, { childList: true, subtree: true })
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', schedule)

  return () => {
    reveal.disconnect()
    chapters.disconnect()
    moving.disconnect()
    mo.disconnect()
    cancelAnimationFrame(raf)
    cancelAnimationFrame(pending)
    removeEventListener('scroll', schedule)
    removeEventListener('resize', schedule)
  }
}
