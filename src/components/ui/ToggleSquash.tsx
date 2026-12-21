import { useRef } from 'react'
import { play } from '../../lib/sound'
import styles from './ui.module.css'

/* Toggle squash: a switch whose knob behaves like something soft. It
   stretches along the track as it leaves, squashes against the far end when
   it lands, then settles. The animation restarts on every flip, so quick
   double-taps still read correctly. */

type Props = {
  checked: boolean
  onChange: (on: boolean) => void
  label: string
  /** Show the label next to the switch (otherwise it is for screen readers). */
  showLabel?: boolean
  /** Skip the switch's own sound (when the change itself makes one). */
  silent?: boolean
  className?: string
}

export function ToggleSquash({ checked, onChange, label, showLabel = true, silent, className }: Props) {
  const flips = useRef(0)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`${styles.toggle} ${className ?? ''}`}
      onClick={(e) => {
        flips.current += 1
        // Alternate between two identical keyframe sets so the browser
        // restarts the squash on every flip.
        e.currentTarget.dataset.flip = String(flips.current % 2)
        const next = !checked
        if (!silent) play(next ? 'on' : 'off')
        onChange(next)
      }}
    >
      <span className={styles.track} aria-hidden="true">
        <span className={styles.knob} />
      </span>
      <span className={showLabel ? styles.toggleLabel : 'visually-hidden'}>{label}</span>
    </button>
  )
}
