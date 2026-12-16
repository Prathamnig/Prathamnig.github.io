import { profile } from '../../content/profile'
import { MODES, hashFor, type Mode } from '../../lib/modes'
import { ModeGlyph } from './ModeGlyph'
import styles from './ModeList.module.css'

type Props = {
  /** The view on screen now, if any (marked as current). */
  current?: Mode | null
  /** The view picked last time (gets a small "Last time" tag). */
  lastUsed?: Mode | null
  /** Called before the address changes, e.g. to close a sheet. */
  onPick?: (mode: Mode) => void
  /** Pointer or keyboard focus on a row (the picker turns its 3D object). */
  onPreview?: (mode: Mode) => void
  previewing?: Mode
  /** Stagger the rows in once (the picker page after the loading screen). */
  entrance?: boolean
}

/** The four views as one frosted list. Each row is a real link (#/gallery…),
 * so a view can also be opened in a new tab. */
export function ModeList({ current, lastUsed, onPick, onPreview, previewing, entrance }: Props) {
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
              data-preview={previewing === m ? 'true' : 'false'}
              onClick={() => onPick?.(m)}
              onPointerEnter={() => onPreview?.(m)}
              onFocus={() => onPreview?.(m)}
            >
              <span className={styles.glyph}>
                <ModeGlyph mode={m} />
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
              <span className={styles.go} aria-hidden="true">
                <svg viewBox="0 0 16 16" width="14" height="14">
                  <path d="M3 8h9M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
