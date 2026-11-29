import type { ReactNode } from 'react'
import { isDev } from '../lib/media'
import styles from './DevPlaceholder.module.css'

/** A labelled box that only appears in `npm run dev`, never on the live site. */
export function DevPlaceholder({ children }: { children: ReactNode }) {
  if (!isDev) return null
  return (
    <div className={styles.box} role="note">
      <strong className={styles.tag}>Placeholder, only shown in npm run dev</strong>
      <p>{children}</p>
    </div>
  )
}
