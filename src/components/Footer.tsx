import { profile } from '../content/profile'
import styles from './Footer.module.css'

export function Footer() {
  return (
    <footer className={`page layer ${styles.footer}`}>
      <p className={styles.copy}>
        © {new Date().getFullYear()} {profile.name} · All rights reserved
      </p>
      <a href="#top" className={styles.top}>
        Back to top <span aria-hidden="true">↑</span>
      </a>
    </footer>
  )
}
