import type { Mode } from '../../lib/modes'
import styles from './ModePreview.module.css'

/** A small moving sketch of each view, so the choice is visual before it is
 * read. Decorative: the row's text says the same thing. Loops pause with
 * reduced motion or the "Pause motion" switch ([data-loop]). */
export function ModePreview({ mode }: { mode: Mode }) {
  return (
    <span className={styles.preview} data-mode={mode} aria-hidden="true">
      {mode === 'gallery' && (
        <span className={styles.wall} data-loop>
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className={styles.cell} data-warm={i % 5 === 1 ? 'true' : 'false'} />
          ))}
        </span>
      )}
      {mode === 'hand' && (
        <svg className={styles.hand} viewBox="0 0 64 64">
          <rect x="17" y="30" width="30" height="26" rx="7" className={styles.palm} />
          {[19, 26.5, 34, 41.5].map((x, i) => (
            <rect
              key={x}
              x={x - 3}
              y={i === 1 ? 10 : i === 0 ? 13 : i === 2 ? 12 : 17}
              width="7"
              height={i === 1 ? 24 : i === 0 ? 21 : i === 2 ? 22 : 17}
              rx="3.5"
              className={styles.finger}
              style={{ animationDelay: `${i * 0.16}s` }}
              data-loop
            />
          ))}
          <rect x="7" y="34" width="7" height="17" rx="3.5" className={styles.thumb} transform="rotate(-38 14 48)" />
        </svg>
      )}
      {mode === 'space' && (
        <span className={styles.space}>
          <span className={styles.orbit} data-loop>
            <span className={styles.moon} />
          </span>
          <span className={styles.astro} data-loop>
            <span className={styles.visor} />
          </span>
        </span>
      )}
      {mode === 'classic' && (
        <span className={styles.page}>
          <span className={styles.lineBig} />
          <span className={styles.line} />
          <span className={styles.line} />
          <span className={styles.lineShort} />
          <span className={styles.block} />
        </span>
      )}
    </span>
  )
}
