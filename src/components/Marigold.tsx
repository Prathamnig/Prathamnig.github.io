import { useMemo } from 'react'
import styles from './Marigold.module.css'

/** The site's mark: a marigold drawn as square "parts" laid out on the
 * golden-angle spiral real flower heads use. The loading screen fills it in
 * one floret at a time; elsewhere it is a small static logo. */

const GOLDEN = Math.PI * (3 - Math.sqrt(5)) // about 137.5 degrees

type Props = {
  /** Total florets in the flower. */
  count?: number
  /** How many are visible. Defaults to all of them. */
  shown?: number
  size?: number
  className?: string
}

export function Marigold({ count = 55, shown = count, size = 28, className }: Props) {
  const florets = useMemo(() => {
    const out = []
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count
      const r = 44 * Math.sqrt(t)
      const a = i * GOLDEN
      // Florets grow toward the rim, like the real flower.
      const s = (count > 80 ? 5.6 : 7.4) * (0.6 + 0.7 * Math.sqrt(t))
      const band = t < 0.28 ? 'deep' : t < 0.74 ? 'mid' : 'rim'
      out.push({ x: r * Math.cos(a), y: r * Math.sin(a), deg: (a * 180) / Math.PI, s, band })
    }
    return out
  }, [count])

  return (
    <svg
      className={`${styles.flower} ${className ?? ''}`}
      viewBox="-50 -50 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      {florets.map((f, i) => (
        <g key={i} transform={`translate(${f.x.toFixed(2)} ${f.y.toFixed(2)}) rotate(${f.deg.toFixed(1)})`}>
          <rect
            className={styles.floret}
            data-band={f.band}
            data-on={i < shown ? 'true' : 'false'}
            x={-f.s / 2}
            y={-f.s / 2}
            width={f.s}
            height={f.s}
            rx={f.s * 0.3}
          />
        </g>
      ))}
    </svg>
  )
}
