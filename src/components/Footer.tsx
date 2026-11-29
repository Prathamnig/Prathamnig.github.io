import { profile } from '../content/profile'
import styles from './Footer.module.css'

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`page ${styles.inner}`}>
        <p>
          © {new Date().getFullYear()} {profile.name}
        </p>
        <p className={styles.made}>Designed and built in Vite, React and three.js</p>
        <a className={styles.top} href="#top">
          Back to top
        </a>
      </div>
    </footer>
  )
}
