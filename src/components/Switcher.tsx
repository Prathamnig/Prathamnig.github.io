import { useState } from 'react'
import { profile } from '../content/profile'
import type { Mode } from '../lib/modes'
import { useMotion } from '../lib/motion'
import { ModeGlyph } from './picker/ModeGlyph'
import { ModeList } from './picker/ModeList'
import { Sheet } from './Sheet'
import styles from './Switcher.module.css'

/** The floating pill at the bottom of every view: switch views, and pause
 * or play motion. */
export function Switcher({ mode, tone = 'day' }: { mode: Mode; tone?: 'day' | 'night' }) {
  const [open, setOpen] = useState(false)
  const { paused, setPaused, reduced } = useMotion()

  return (
    <>
      <nav className={styles.pill} data-tone={tone} aria-label="Views">
        <button type="button" className={styles.views} onClick={() => setOpen(true)} aria-haspopup="dialog">
          <span className={styles.glyph}>
            <ModeGlyph mode={mode} />
          </span>
          <span>
            <span className={styles.label}>View: </span>
            {profile.modes[mode].name}
          </span>
          <svg viewBox="0 0 12 8" width="11" height="8" aria-hidden="true" className={styles.caret}>
            <path d="M1.5 6.5L6 2l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        {mode !== 'classic' && (
          <button
            type="button"
            className={styles.motion}
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
            title={reduced ? 'Your system asks for less motion, so motion starts paused' : undefined}
          >
            <span className={styles.motionIcon} data-paused={paused ? 'true' : 'false'} aria-hidden="true" />
            <span className="visually-hidden">Pause motion</span>
          </button>
        )}
      </nav>
      <Sheet open={open} onClose={() => setOpen(false)} title="Switch view">
        <ModeList current={mode} onPick={() => setOpen(false)} />
      </Sheet>
    </>
  )
}
