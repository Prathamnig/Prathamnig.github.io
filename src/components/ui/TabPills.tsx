import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { play } from '../../lib/sound'
import styles from './ui.module.css'

/* Tab pill glide: the highlight travels between tabs like an inchworm. The
   edge in the direction of travel leaves first and the other edge follows,
   so the pill stretches across the gap and then gathers itself up. Arrow
   keys, Home and End move between tabs (the ARIA tabs pattern). */

export type Tab = { id: string; label: string; count?: number }

type Props = {
  tabs: Tab[]
  value: string
  onChange: (id: string) => void
  label: string
  /** id of the element the tabs control. */
  controls: string
}

export function TabPills({ tabs, value, onChange, label, controls }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState<{ l: number; r: number; dir: 1 | -1 } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = list.current?.querySelector<HTMLElement>(`[data-tab="${value}"]`)
      const box = list.current
      if (!el || !box) return
      const l = el.offsetLeft
      // An absolute child's `right` is measured from the visible box, even
      // when the row scrolls sideways, so this can go negative. That's fine.
      const r = box.clientWidth - (el.offsetLeft + el.offsetWidth)
      setEdges((prev) => ({ l, r, dir: prev && l < prev.l ? -1 : 1 }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (list.current) ro.observe(list.current)
    return () => ro.disconnect()
  }, [value, tabs])

  const pick = (id: string) => {
    if (id === value) return
    play('glide')
    onChange(id)
  }

  const onKey = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === value)
    let next = -1
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length
    if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = tabs.length - 1
    if (next < 0) return
    e.preventDefault()
    pick(tabs[next].id)
    list.current?.querySelector<HTMLElement>(`[data-tab="${tabs[next].id}"]`)?.focus()
  }

  return (
    <div ref={list} className={styles.tabs} role="tablist" aria-label={label} onKeyDown={onKey}>
      {edges && (
        <span
          className={styles.tabPill}
          data-dir={edges.dir}
          style={{ left: edges.l, right: edges.r }}
          aria-hidden="true"
        />
      )}
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          data-tab={t.id}
          id={`tab-${t.id}`}
          aria-selected={t.id === value}
          aria-controls={controls}
          tabIndex={t.id === value ? 0 : -1}
          className={styles.tab}
          onClick={() => pick(t.id)}
        >
          {t.label}
          {t.count !== undefined && <span className={styles.tabCount}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}
