import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { crafts } from '../../content/work'
import { projects } from '../../lib/projects'
import { goTo, SECTIONS, useSite } from '../../lib/site'
import { play } from '../../lib/sound'
import styles from './ui.module.css'

/* Search expand: a round search button that opens into a field, from its
   own right edge, so the nav around it never shifts. Results appear as you
   type: projects open their details, crafts and chapters scroll into view.
   "/" or Ctrl/Cmd + K opens it from anywhere; Escape closes it. Built as an
   ARIA combobox, so arrow keys and screen readers work. */

type Result = { key: string; title: string; meta: string; run: () => void }

export function SearchExpand() {
  const { openProject } = useSite()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const listId = useId()

  const all = useMemo<(Result & { hay: string })[]>(
    () => [
      ...projects.map((p) => ({
        key: p.id,
        title: p.title,
        meta: [p.kind === 'web' ? 'Website' : 'Roblox game', p.role].filter(Boolean).join(', '),
        hay: [p.title, p.summary, p.role, ...p.stack, ...p.facts.map((f) => f.value)].join(' ').toLowerCase(),
        run: () => openProject(p.id),
      })),
      ...crafts.map((c) => ({
        key: `craft-${c.id}`,
        title: c.name,
        meta: 'What I do',
        hay: `${c.name} ${c.text}`.toLowerCase(),
        run: () => goTo('craft'),
      })),
      ...SECTIONS.map((s) => ({
        key: `section-${s.id}`,
        title: s.label,
        meta: 'Go to section',
        hay: s.label.toLowerCase(),
        run: () => goTo(s.id),
      })),
    ],
    [openProject],
  )

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return all.filter((r) => !r.key.startsWith('craft-')).slice(0, 6)
    return all.filter((r) => term.split(/\s+/).every((w) => r.hay.includes(w))).slice(0, 8)
  }, [q, all])

  const expand = () => {
    if (open) return
    play('open')
    setOpen(true)
    // Focus now, not next frame, so keys typed straight after "/" land.
    input.current?.focus({ preventScroll: true })
  }
  const collapse = (refocus = false) => {
    setOpen(false)
    setQ('')
    if (refocus) wrap.current?.querySelector<HTMLButtonElement>('button')?.focus()
  }

  // "/" and Ctrl/Cmd + K open search from anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest('input, textarea, [contenteditable="true"]')
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
        if (document.querySelector('dialog[open]')) return
        e.preventDefault()
        expand()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const choose = (r: Result) => {
    play('tick')
    collapse()
    r.run()
  }

  return (
    <div
      ref={wrap}
      className={styles.search}
      data-open={open ? 'true' : 'false'}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node)) collapse()
      }}
    >
      <div className={styles.searchField}>
      <button
        type="button"
        className={styles.searchButton}
        onClick={() => (open ? input.current?.focus() : expand())}
        tabIndex={open ? -1 : 0}
        aria-label="Search projects (press / )"
      >
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <circle cx="8.6" cy="8.6" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12.8 12.8l4.2 4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      <input
        ref={input}
        className={styles.searchInput}
        type="search"
        role="combobox"
        aria-label="Search games, crafts and sections"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
        placeholder="Search games, crafts"
        value={q}
        tabIndex={open ? 0 : -1}
        onChange={(e) => {
          setQ(e.target.value)
          setActive(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            collapse(true)
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(results.length - 1, a + 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(0, a - 1))
          } else if (e.key === 'Enter' && results[active]) {
            e.preventDefault()
            choose(results[active])
          }
        }}
      />
      </div>
      {open && (
        <div className={styles.searchResults} data-surface="night">
          {results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Results">
              {results.map((r, i) => (
                <li
                  key={r.key}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={styles.searchOption}
                  onPointerDown={(e) => e.preventDefault()}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(r)}
                >
                  <span className={styles.searchTitle}>{r.title}</span>
                  <span className={styles.searchMeta}>{r.meta}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.searchEmpty} role="status">
              Nothing matches “{q}”. Try a game name, or a craft like VFX.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
