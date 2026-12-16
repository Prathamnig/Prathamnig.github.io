import { useEffect, useRef } from 'react'
import { profile } from '../../content/profile'
import type { Mode } from '../../lib/modes'
import { Marigold } from '../Marigold'
import { ModeList } from './ModeList'
import styles from './Picker.module.css'

/** The view picker: who this is, then the four ways to look around. */
export function Picker({ lastUsed, entrance }: { lastUsed: Mode | null; entrance: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Move focus to the question so keyboard and screen reader users start here.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main id="main" className={styles.picker} data-entrance={entrance ? 'true' : 'false'}>
      <section className={styles.intro} aria-label="About this site">
        <Marigold size={56} className={styles.mark} />
        <h1 className={styles.name}>{profile.name}</h1>
        <p className={styles.line}>{profile.intro}</p>
      </section>
      <section className={styles.choose} aria-labelledby="picker-title">
        <h2 id="picker-title" ref={heading} tabIndex={-1} className={styles.question}>
          {profile.picker.heading}
        </h2>
        <ModeList lastUsed={lastUsed} entrance={entrance} />
        <p className={styles.note}>{profile.picker.note}</p>
      </section>
    </main>
  )
}
