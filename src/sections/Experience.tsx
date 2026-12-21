import { useState, type CSSProperties } from 'react'
import { profile } from '../content/profile'
import { formatMonth, projects } from '../lib/projects'
import { SectionHead } from './SectionHead'
import styles from './sections.module.css'

const YEAR = 365.25 * 24 * 3600 * 1000

/* Experience as lanes on a shared "years ago" axis ending at today. Each bar
   draws from its start toward now when it scrolls in. A fading tail means
   "at least this long". Marks on the Roblox lane are games, placed on the
   date Roblox says each was created; hover or focus one for its name. */
export function Experience() {
  const { lanes, heading, intro } = profile.experience
  const span = Math.max(...lanes.map((l) => l.years)) + 1
  const [now] = useState(() => Date.now())
  const pos = (yearsAgo: number) => `${(1 - yearsAgo / span) * 100}%`
  const dated = projects.filter((p) => p.created)
  const ticks = Array.from({ length: span + 1 }, (_, i) => span - i)

  return (
    <section id="experience" className={styles.section} data-chapter="light" aria-labelledby="experience-title">
      <div className="page">
        <SectionHead id="experience" title={heading} intro={intro} />
        <div className={styles.timeline}>
          <ol className={styles.lanes}>
            {lanes.map((lane, li) => {
              const dots = lane.showGames ? dated : []
              return (
                <li key={lane.title} className={styles.lane} data-reveal="" style={{ '--i': li } as CSSProperties}>
                  <div className={styles.laneText}>
                    <h3 className={styles.laneTitle}>{lane.title}</h3>
                    <p className={styles.laneLabel}>{lane.label}</p>
                    <p className={styles.laneBody}>{lane.text}</p>
                  </div>
                  <div className={styles.track}>
                    <span
                      className={styles.bar}
                      data-at-least={lane.atLeast ? 'true' : 'false'}
                      style={{ '--from': pos(lane.years) } as CSSProperties}
                      aria-hidden="true"
                    />
                    {dots.map((p, di) => {
                      const ago = (now - new Date(p.created!).getTime()) / YEAR
                      return (
                        <span
                          key={p.id}
                          className={styles.mark}
                          style={{ left: pos(Math.max(0, Math.min(span, ago))), '--d': di } as CSSProperties}
                          tabIndex={0}
                          role="img"
                          aria-label={`${p.title}, created ${formatMonth(p.created!)}`}
                          data-label={`${p.title}, ${formatMonth(p.created!)}`}
                        />
                      )
                    })}
                  </div>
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
      </div>
    </section>
  )
}
