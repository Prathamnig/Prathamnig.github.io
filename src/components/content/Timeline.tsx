import { useState, type CSSProperties } from 'react'
import { profile } from '../../content/profile'
import { formatMonth, projects } from '../../lib/projects'
import styles from './content.module.css'

const YEAR = 365.25 * 24 * 3600 * 1000

/** Experience as lanes on a shared "years ago" axis, ending at today. A
 * fading tail means "at least this long" (4+ years). Dots on the Roblox lane
 * are games, placed on the date Roblox says each was created. */
export function Timeline() {
  const { lanes } = profile.experience
  const span = Math.max(...lanes.map((l) => l.years)) + 1
  const [now] = useState(() => Date.now())
  const pos = (yearsAgo: number) => `${(1 - yearsAgo / span) * 100}%`
  const dated = projects.filter((p) => p.created)
  const ticks = Array.from({ length: span + 1 }, (_, i) => span - i)

  return (
    <div className={styles.timeline}>
      <ol className={styles.lanes}>
        {lanes.map((lane) => {
          const dots = lane.showGames ? dated : []
          return (
            <li key={lane.title} className={styles.lane}>
              <div className={styles.laneText}>
                <h3 className={styles.laneTitle}>{lane.title}</h3>
                <p className={styles.laneLabel}>{lane.label}</p>
                <p className={styles.laneBody}>{lane.text}</p>
              </div>
              <div className={styles.track} aria-hidden="true">
                <span
                  className={styles.bar}
                  data-at-least={lane.atLeast ? 'true' : 'false'}
                  style={{ '--from': pos(lane.years) } as CSSProperties}
                />
                {dots.map((p) => {
                  const ago = (now - new Date(p.created!).getTime()) / YEAR
                  return (
                    <span
                      key={p.id}
                      className={styles.dot}
                      style={{ left: pos(Math.max(0, Math.min(span, ago))) }}
                      data-label={`${p.title}, ${formatMonth(p.created!)}`}
                    />
                  )
                })}
              </div>
              {dots.length > 0 && (
                <ul className="visually-hidden">
                  {dots.map((p) => (
                    <li key={p.id}>
                      {p.title}, created {formatMonth(p.created!)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
      <div className={styles.axis} aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} style={{ left: pos(t) }}>
            {t === 0 ? 'Now' : t === span ? `${t} years ago` : t}
          </span>
        ))}
      </div>
    </div>
  )
}
