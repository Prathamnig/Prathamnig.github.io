/* Smooth wheel scrolling, without a library.

   The page keeps its native scroll position (so sticky elements, anchors,
   find-in-page and the scrollbar all behave normally). Only mouse-wheel and
   trackpad input is eased: each wheel event moves a target, and every frame
   the real scroll position glides toward it. Keyboard, touch, the scrollbar
   and assistive tech scroll natively.

   Off for coarse pointers (phones already have momentum scrolling), for
   reduced motion, inside open dialogs and inside any element that can still
   scroll itself. */

let target = 0
let current = 0
let raf = 0
let last = 0
let driving = false
let active = false

const maxScroll = () => document.documentElement.scrollHeight - innerHeight

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
  last = now
  // Exponential approach: frame-rate independent, never overshoots.
  current += (target - current) * (1 - Math.exp(-dt * 9.5))
  if (Math.abs(target - current) < 0.4) current = target
  driving = true
  window.scrollTo(0, current)
  if (current !== target) raf = requestAnimationFrame(frame)
  else {
    raf = 0
    // Let the last scroll event land before native input takes over again.
    requestAnimationFrame(() => (driving = false))
  }
}

function run() {
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
}

function canScrollItself(el: Element | null, dy: number): boolean {
  for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
    const s = getComputedStyle(n)
    if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 1) {
      if (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0) return true
    }
  }
  return false
}

function onWheel(e: WheelEvent) {
  if (e.ctrlKey || e.defaultPrevented) return // pinch-zoom, or handled elsewhere
  if (document.querySelector('dialog[open]')) return
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
  const t = e.target as Element | null
  if (t?.closest('[data-native-scroll]') || canScrollItself(t, e.deltaY)) return
  e.preventDefault()
  const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1
  if (!raf) current = target = scrollY
  target = Math.max(0, Math.min(maxScroll(), target + e.deltaY * unit))
  run()
}

function onScroll() {
  // Someone else moved the page (keyboard, scrollbar, an anchor): follow.
  if (!driving) {
    cancelAnimationFrame(raf)
    raf = 0
    current = target = scrollY
  }
}

function onKeyOrPointer() {
  if (raf) {
    cancelAnimationFrame(raf)
    raf = 0
    driving = false
    current = target = scrollY
  }
}

export function startSmoothScroll(): () => void {
  const fine = matchMedia('(pointer: fine)').matches
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!fine || reduced || active) return () => {}
  active = true
  current = target = scrollY
  document.documentElement.classList.add('lenis-on')
  addEventListener('wheel', onWheel, { passive: false })
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('keydown', onKeyOrPointer)
  addEventListener('pointerdown', onKeyOrPointer)
  return () => {
    active = false
    cancelAnimationFrame(raf)
    raf = 0
    document.documentElement.classList.remove('lenis-on')
    removeEventListener('wheel', onWheel)
    removeEventListener('scroll', onScroll)
    removeEventListener('keydown', onKeyOrPointer)
    removeEventListener('pointerdown', onKeyOrPointer)
  }
}

/** Scrolls to an element (or a y position) with the same easing as the
 * wheel, then moves keyboard focus to `focus` if given. */
export function scrollToTarget(to: Element | number, focus?: HTMLElement | null) {
  const y =
    typeof to === 'number' ? to : Math.max(0, to.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(to).scrollMarginTop) || 0))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) window.scrollTo(0, y)
  else if (active) {
    if (!raf) current = scrollY
    target = Math.min(maxScroll(), y)
    run()
  } else window.scrollTo({ top: y, behavior: 'smooth' })
  focus?.focus({ preventScroll: true })
}
