import { crafts } from '../content/work'
import { profile } from '../content/profile'
import { useMotion } from '../lib/motion'
import styles from './Band.module.css'

/** The strip under the hero: a slow ticker of crafts, then the big numbers. */
export function Band() {
  const { paused } = useMotion()
  const words = crafts.map((c) => c.name)
  const run = [...words, ...words]
  return (
    <section className={styles.band} aria-label="At a glance">
      <div className={styles.ticker} data-paused={paused ? 'true' : 'false'} aria-hidden="true">
        <div className={styles.track}>
          {[0, 1].map((k) => (
            <span key={k} className={styles.group}>
              {run.map((w, i) => (
                <span key={i} className={styles.word}>
                  {w}
                  <span className={styles.stud} />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <ul className={`page ${styles.figures}`}>
        {profile.figures.map((f) => (
          <li key={f.text} className={styles.figure}>
            <span className={styles.big}>{f.figure}</span>
            <span className={styles.text}>{f.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
