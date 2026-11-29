import { profile } from '../content/profile'
import styles from './Nav.module.css'

export function Nav({ items }: { items: { href: string; label: string }[] }) {
  return (
    <header className={`page layer ${styles.bar}`}>
      <a className={styles.brand} href="#top">
        <span className={styles.emblem} aria-hidden="true" />
        {profile.name}
      </a>
      <nav aria-label="Sections">
        <ul className={styles.list} data-count={items.length}>
          {items.map((it) => (
            <li key={it.href}>
              <a className={styles.link} href={it.href}>
                {it.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
