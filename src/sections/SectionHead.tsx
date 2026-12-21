import type { ReactNode } from 'react'
import { Decode } from '../lib/Decode'
import styles from './sections.module.css'

/** A chapter's heading: the title decodes in when it scrolls into view, the
 * intro settles in underneath. The heading takes focus when the menu or
 * search jumps here, so screen readers start in the right place. */
export function SectionHead({ id, title, intro, aside }: { id: string; title: string; intro?: string; aside?: ReactNode }) {
  return (
    <header className={styles.head}>
      <Decode as="h2" id={`${id}-title`} className={styles.title} text={title} tabIndex={-1} />
      {intro && (
        <p className={styles.intro} data-reveal="" style={{ '--i': 2 } as React.CSSProperties}>
          {intro}
        </p>
      )}
      {aside && <div className={styles.aside}>{aside}</div>}
    </header>
  )
}
