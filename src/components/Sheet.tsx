import { useEffect, useRef, useState, type ReactNode } from 'react'
import styles from './Sheet.module.css'

type Props = {
  open: boolean
  onClose: () => void
  /** Read out when the sheet opens. */
  title: string
  /** Show the title as a heading at the top. */
  showTitle?: boolean
  children: ReactNode
  /** 'night' for the zero gravity view. */
  tone?: 'day' | 'night'
}

/** An iOS-style sheet: slides up from the bottom on phones, floats in the
 * middle on wider screens. Built on <dialog>, so focus stays inside, Escape
 * closes it and the page behind is inert. Drag the handle down to dismiss. */
export function Sheet({ open, onClose, title, showTitle = true, children, tone = 'day' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  // Keeps the content in place while the sheet animates out.
  const [mounted, setMounted] = useState(open)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.dataset.state = 'opening'
      setMounted(true)
      d.showModal()
      // Next frame: let the closed styles apply first so the spring plays.
      requestAnimationFrame(() => requestAnimationFrame(() => (d.dataset.state = 'open')))
    } else if (!open && d.open) {
      d.dataset.state = 'closing'
      const t = window.setTimeout(() => {
        d.close()
        setMounted(false)
      }, 240)
      return () => clearTimeout(t)
    }
  }, [open])

  // Escape (the dialog's "cancel") goes through our close so it animates.
  useEffect(() => {
    const d = ref.current
    if (!d) return
    const onCancel = (e: Event) => {
      e.preventDefault()
      closeRef.current()
    }
    d.addEventListener('cancel', onCancel)
    return () => d.removeEventListener('cancel', onCancel)
  }, [])

  // Drag the handle down to dismiss (touch and mouse).
  const drag = useRef<{ y: number; dy: number; id: number } | null>(null)
  const onDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    panel.current?.style.setProperty('transition', 'none')
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    d.dy = Math.max(0, e.clientY - d.y)
    panel.current?.style.setProperty('translate', `0 ${d.dy}px`)
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    const p = panel.current
    if (!p) return
    p.style.removeProperty('transition')
    p.style.removeProperty('translate')
    if (d && d.dy > 110) closeRef.current()
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={title}
      data-tone={tone}
      {...(tone === 'night' ? { 'data-night': '' } : {})}
      onClick={(e) => {
        // A click on the dimmed backdrop (the dialog element itself) closes.
        if (e.target === ref.current) onClose()
      }}
    >
      <div ref={panel} className={styles.panel}>
        <div
          className={styles.grab}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-hidden="true"
        >
          <span className={styles.handle} />
        </div>
        <header className={styles.top}>
          {showTitle ? <h2 className={styles.title}>{title}</h2> : <span />}
          <button type="button" className={styles.close} onClick={onClose}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span className="visually-hidden">Close</span>
          </button>
        </header>
        <div className={styles.body}>{mounted && children}</div>
      </div>
    </dialog>
  )
}
