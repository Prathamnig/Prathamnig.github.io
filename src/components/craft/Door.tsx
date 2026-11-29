import styles from './Door.module.css'

/** An arched panel door with a brass nameplate and lever handle, after the
 * doors in the reference reel. Pure drawing: the parent decides if it opens. */
export function Door({ paint, plate, open }: { paint: string; plate: string; open: boolean }) {
  const grooves = [22, 34, 46, 58, 70, 82, 94]
  return (
    <span className={styles.frame} data-open={open ? 'true' : 'false'}>
      <svg className={styles.inside} viewBox="0 0 120 220" aria-hidden="true" focusable="false">
        <path d="M0 220V60a60 60 0 0 1 120 0v160z" className={styles.insideFill} />
        <path d="M14 220V66a46 46 0 0 1 92 0v154z" className={styles.insideLight} />
      </svg>
      <svg className={styles.leaf} viewBox="0 0 120 220" aria-hidden="true" focusable="false">
        <path d="M0 220V60a60 60 0 0 1 120 0v160z" style={{ fill: paint }} />
        <path d="M5 220V60a55 55 0 0 1 110 0v160" className={styles.bead} />
        {grooves.map((x) => (
          <g key={x}>
            <line x1={x} y1={x < 30 || x > 90 ? 74 : 52} x2={x} y2={212} className={styles.groove} />
            <line x1={x + 1.2} y1={x < 30 || x > 90 ? 74 : 52} x2={x + 1.2} y2={212} className={styles.grooveLight} />
          </g>
        ))}
        <g className={styles.brass}>
          <rect x="27" y="92" width="66" height="22" rx="1.5" />
          <rect x="29" y="94" width="62" height="18" rx="1" className={styles.plateInner} />
          <circle cx="31.5" cy="103" r="1" className={styles.screw} />
          <circle cx="88.5" cy="103" r="1" className={styles.screw} />
          <text x="60" y="107.4" className={styles.plateText}>
            {plate}
          </text>
          <rect x="94" y="140" width="7" height="13" rx="3.5" />
          <rect x="78" y="141.5" width="21" height="4.6" rx="2.3" />
          <rect x="96.2" y="158" width="2.6" height="7" rx="1.3" className={styles.keyhole} />
        </g>
      </svg>
    </span>
  )
}
