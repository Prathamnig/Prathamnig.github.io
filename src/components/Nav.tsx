import { useEffect, useState, type CSSProperties } from 'react'
import { links } from '../content/links'
import { profile } from '../content/profile'
import { BrandIcon } from './BrandIcon'
import styles from './Nav.module.css'

type Item = { href: string; label: string }

// The four accounts shown in the top-right pill (all seven are in the menu,
// the orbit and the contact list).
const PILL = ['Instagram', 'X', 'YouTube', 'GitHub']

export function Nav({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [current, setCurrent] = useState('#top')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Highlight the section in view.
  useEffect(() => {
    const ids = items.map((i) => i.href.slice(1))
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent('#' + e.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [items])

  // Close the phone menu with Escape, and stop the page scrolling behind it.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className={styles.bar} data-scrolled={scrolled ? 'true' : 'false'}>
      <a className={styles.logo} href="#top" aria-label={`${profile.name}, back to top`}>
        {profile.logo}
        <span className={styles.dot} aria-hidden="true" />
      </a>

      <nav className={styles.center} aria-label="Sections">
        <ul className={styles.pill}>
          {items.map((it) => (
            <li key={it.href}>
              <a
                className={styles.link}
                href={it.href}
                aria-current={current === it.href ? 'true' : undefined}
              >
                {it.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <ul className={`${styles.pill} ${styles.socials}`} aria-label="Accounts">
        {links
          .filter((l) => PILL.includes(l.name))
          .map((l) => (
            <li key={l.name}>
              <a
                className={styles.icon}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${l.name} (opens in a new tab)`}
                title={l.name}
              >
                <BrandIcon path={l.icon} size={15} />
              </a>
            </li>
          ))}
      </ul>

      <button
        type="button"
        className={styles.menuButton}
        aria-expanded={open}
        aria-controls="phone-menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.burger} data-open={open ? 'true' : 'false'} aria-hidden="true" />
        {open ? 'Close' : 'Menu'}
      </button>

      <div id="phone-menu" className={styles.sheet} data-open={open ? 'true' : 'false'} hidden={!open}>
        <nav aria-label="Sections">
          <ul className={styles.sheetList}>
            {[{ href: '#top', label: 'Home' }, ...items].map((it, i) => (
              <li key={it.href} style={{ '--i': i } as CSSProperties}>
                <a href={it.href} onClick={() => setOpen(false)}>
                  {it.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <ul className={styles.sheetSocials} aria-label="Accounts">
          {links.map((l) => (
            <li key={l.name}>
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                <BrandIcon path={l.icon} size={18} />
                <span>{l.name}</span>
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
