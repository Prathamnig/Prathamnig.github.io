import { profile } from '../content/profile'
import styles from './Footer.module.css'

export function Footer() {
  return (
    <footer className={`page layer ${styles.footer}`}>
      <p>
        © {new Date().getFullYear()} {profile.name}
      </p>
      <a href="#top" className={styles.top}>
        Back to top
      </a>
    </footer>
  )
}
