import { profile } from '../../content/profile'
import { MODES, hashFor, type Mode } from '../../lib/modes'
import { ModePreview } from './ModePreview'
import styles from './ModeList.module.css'

type Props = {
  /** The view on screen now, if any (marked as current). */
  current?: Mode | null
  /** The view picked last time (gets a small "Last time" tag). */
  lastUsed?: Mode | null
  /** Called before the address changes, e.g. to close a sheet. */
  onPick?: (mode: Mode) => void
  /** Stagger the rows in once (the picker page after the loading screen). */
  entrance?: boolean
}

/** The four views as one grouped list, iOS settings style. Each row is a
 * real link (#/gallery...), so views can be opened in a new tab too. */
export function ModeList({ current, lastUsed, onPick, entrance }: Props) {
  return (
    <ul className={styles.list} data-entrance={entrance ? 'true' : 'false'}>
      {MODES.map((m, i) => {
        const info = profile.modes[m]
        const isCurrent = current === m
        return (
          <li key={m} style={{ '--i': i } as React.CSSProperties}>
            <a
              className={styles.row}
              href={hashFor(m)}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onPick?.(m)}
            >
              <span className={styles.thumb}>
                <ModePreview mode={m} />
              </span>
              <span className={styles.text}>
                <span className={styles.name}>
                  {info.name}
                  {isCurrent ? (
                    <span className={styles.badge}>Open now</span>
                  ) : (
                    lastUsed === m && <span className={styles.badge}>{profile.picker.lastUsed}</span>
                  )}
                </span>
                <span className={styles.desc}>{info.text}</span>
              </span>
              <svg className={styles.chevron} viewBox="0 0 10 16" width="9" height="15" aria-hidden="true">
                <path d="M2 2l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
