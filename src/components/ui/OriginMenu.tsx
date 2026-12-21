import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { play } from '../../lib/sound'
import styles from './ui.module.css'

/* Origin-aware menu: the panel grows out of the exact point it was opened
   from. Clicked, it unfolds from under the pointer; opened from the
   keyboard, from the middle of the button. Closing folds it back to the same
   point. Escape, a click outside or tabbing away closes it, and focus
   returns to the button. */

type Props = {
  label: string
  /** The button's visible content. */
  trigger: ReactNode
  children: (close: (refocus?: boolean) => void) => ReactNode
  className?: string
}

export function OriginMenu({ label, trigger, children, className }: Props) {
  const [state, setState] = useState<'closed' | 'open' | 'closing'>('closed')
  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const origin = useRef<{ x: number; y: number } | null>(null)
  const open = state === 'open'

  const close = (refocus = true) => {
    if (state !== 'open') return
    play('close')
    setState('closing')
    if (refocus) btn.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (state !== 'closing') return
    const t = window.setTimeout(() => setState('closed'), 380)
    return () => clearTimeout(t)
  }, [state])

  // Place the panel under the button, then aim its transform-origin at the
  // point the menu was opened from.
  useLayoutEffect(() => {
    if (state !== 'open') return
    const b = btn.current?.getBoundingClientRect()
    const p = panel.current
    if (!b || !p) return
    const margin = 12
    const width = Math.min(440, innerWidth - margin * 2)
    p.style.width = `${width}px`
    const left = Math.max(margin, Math.min(innerWidth - width - margin, b.right - width))
    const top = b.bottom + 10
    p.style.left = `${left}px`
    p.style.top = `${top}px`
    p.style.maxHeight = `${innerHeight - top - margin}px`
    const o = origin.current ?? { x: b.left + b.width / 2, y: b.top + b.height / 2 }
    p.style.transformOrigin = `${(o.x - left).toFixed(1)}px ${(o.y - top).toFixed(1)}px`
    requestAnimationFrame(() => {
      p.dataset.state = 'open'
      p.querySelector<HTMLElement>('a, button, [tabindex="0"]')?.focus({ preventScroll: true })
    })
  }, [state])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
      }
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) close(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  })

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`${styles.menuButton} ${className ?? ''}`}
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={label}
        data-open={open ? 'true' : 'false'}
        onClick={(e) => {
          if (open) return close()
          // detail is 0 for keyboard "clicks": open from the middle then.
          origin.current = e.detail > 0 ? { x: e.clientX, y: e.clientY } : null
          play('open')
          setState('open')
        }}
      >
        {trigger}
      </button>
      {state !== 'closed' && (
        <div
          ref={panel}
          id="site-menu"
          className={styles.menuPanel}
          data-state={state === 'closing' ? 'closing' : 'opening'}
          data-surface="night"
          role="region"
          aria-label={label}
          onBlur={(e) => {
            const next = e.relatedTarget as Node | null
            if (next && !panel.current?.contains(next) && !btn.current?.contains(next)) close(false)
          }}
        >
          {children(close)}
        </div>
      )}
    </>
  )
}
