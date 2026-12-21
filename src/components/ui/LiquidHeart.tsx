import { useId, useRef } from 'react'
import { shortlist, useShortlist } from '../../lib/shortlist'
import { play } from '../../lib/sound'
import styles from './ui.module.css'

/* Liquid heart: shortlisting a project pours marigold into the heart. The
   surface sloshes while it fills and settles flat; a few small parts spark
   off the rim. Un-shortlisting drains it. The wave only moves during the
   pour, never on a loop. */

const HEART = 'M16 27.2c-.5 0-1-.2-1.4-.5C9.3 22.4 4 17.9 4 12.2 4 8.6 6.8 5.8 10.3 5.8c2.3 0 4.4 1.2 5.7 3.1 1.3-1.9 3.4-3.1 5.7-3.1 3.5 0 6.3 2.8 6.3 6.4 0 5.7-5.3 10.2-10.6 14.5-.4.3-.9.5-1.4.5z'
const WAVE = 'M-32 3 Q-24 0 -16 3 T0 3 T16 3 T32 3 T48 3 T64 3 V40 H-32 Z'

export function LiquidHeart({ id, title, size = 'md' }: { id: string; title: string; size?: 'md' | 'lg' }) {
  const list = useShortlist()
  const on = list.includes(id)
  const clip = useId()
  const btn = useRef<HTMLButtonElement>(null)

  return (
    <button
      ref={btn}
      type="button"
      className={styles.heart}
      data-size={size}
      data-on={on ? 'true' : 'false'}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation()
        const el = btn.current
        if (el) {
          el.dataset.pour = 'false'
          // Restart the slosh and the sparks on every press.
          void el.offsetWidth
          el.dataset.pour = 'true'
        }
        play(on ? 'off' : 'heart')
        shortlist.toggle(id)
      }}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={clip}>
            <path d={HEART} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <g className={styles.heartLevel}>
            <path className={styles.heartWave} d={WAVE} />
          </g>
        </g>
        <path className={styles.heartLine} d={HEART} />
      </svg>
      <span className={styles.sparks} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} style={{ '--a': `${i * 60 + 15}deg` } as React.CSSProperties} />
        ))}
      </span>
      <span className="visually-hidden">Shortlist {title}</span>
    </button>
  )
}
