import { useId, useState, type CSSProperties } from 'react'
import { asset } from '../../lib/media'
import styles from './BeforeAfter.module.css'

/** Before and after slider. A real range input underneath, so arrow keys,
 * Home/End and touch dragging all work. */
export function BeforeAfter({ before, after, alt }: { before: string; after: string; alt: string }) {
  const [pos, setPos] = useState(50)
  const id = useId()
  return (
    <div className={styles.wrap} style={{ '--pos': `${pos}%` } as CSSProperties}>
      <img src={asset(after)} alt={`After: ${alt}`} className={styles.img} loading="lazy" />
      <img src={asset(before)} alt={`Before: ${alt}`} className={`${styles.img} ${styles.before}`} loading="lazy" />
      <span className={styles.divider} aria-hidden="true" />
      <span className={`${styles.tag} ${styles.tagBefore}`} aria-hidden="true">
        Before
      </span>
      <span className={`${styles.tag} ${styles.tagAfter}`} aria-hidden="true">
        After
      </span>
      <label htmlFor={id} className="visually-hidden">
        How much of the before image to show
      </label>
      <input
        id={id}
        className={styles.range}
        type="range"
        min={0}
        max={100}
        value={pos}
        aria-valuetext={`${pos}% before`}
        onChange={(e) => setPos(Number(e.target.value))}
      />
    </div>
  )
}
