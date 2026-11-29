import { useState, type CSSProperties } from 'react'
import { games } from '../content/games'
import { links } from '../content/links'
import { profile } from '../content/profile'
import stats from '../content/stats.json'
import { useMotion } from '../lib/motion'
import { BrandIcon, inkFor } from './BrandIcon'
import { OrbitStage } from './orbit/OrbitStage'
import styles from './Hero.module.css'

const TICKS = 32

type GameStats = { visits: number | null }
const allStats = (stats as { games: Record<string, GameStats> }).games

function totalVisitsLabel(): string {
  let sum = 0
  for (const g of games) {
    const v = allStats[String(g.placeId)]?.visits
    if (typeof v !== 'number') return '3M+'
    sum += v
  }
  if (sum >= 1_000_000) return `${(Math.floor(sum / 100_000) / 10).toFixed(1)}M+`
  if (sum >= 1_000) return `${Math.floor(sum / 100) / 10}K+`
  return String(sum)
}

/** Redesigned Hero: Clean asymmetric editorial left column + unobstructed
 *  3D raymarched black hole stage on the right, with a docked Apple Glass
 *  social bar and pinned dive scroll. */
export function Hero() {
  const { hero } = profile
  const { paused, setPaused } = useMotion()
  const [live, setLive] = useState(false)
  const visits = totalVisitsLabel()

  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.pin}>
        <div className={`page ${styles.layout}`}>
          <div className={styles.editorial}>
            <div className={styles.badges}>
              <span className={styles.eyebrow}>
                <span className={styles.statusDot} aria-hidden="true" />
                {hero.eyebrow}
              </span>
              <span className={styles.readoutPill} aria-hidden="true">
                r = <span id="horizon-readout">5.12</span> {hero.readoutUnit}
              </span>
            </div>

            <h1 id="hero-title" className={styles.greeting}>
              Pratham Anand
            </h1>

            <p className={styles.tagline}>
              Crafting <span className={styles.accent}>high-impact Roblox worlds</span>, tactile UI,
              VFX, SFX &amp; modern web experiences.
            </p>

            <div className={styles.glassCard}>
              <div className={styles.metrics} aria-label="Highlights">
                <div className={styles.metric}>
                  <span className={styles.metricValue}>{visits}</span>
                  <span className={styles.metricLabel}>Total Visits</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricValue}>1,000+</span>
                  <span className={styles.metricLabel}>Peak CCU</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricValue}>4+ yrs</span>
                  <span className={styles.metricLabel}>Experience</span>
                </div>
              </div>

              <div className={styles.actions}>
                <a className={styles.primary} href="#games">
                  {hero.secondaryAction}
                  <span aria-hidden="true"> →</span>
                </a>
                <a className={styles.secondary} href="#contact">
                  {hero.primaryAction}
                  <span aria-hidden="true"> ↗</span>
                </a>
                <button
                  type="button"
                  className={styles.pause}
                  onClick={() => setPaused(!paused)}
                  aria-label={paused ? 'Play 3D motion' : 'Pause 3D motion'}
                  title={paused ? 'Play 3D motion' : 'Pause 3D motion'}
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    {paused ? (
                      <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
                    ) : (
                      <>
                        <rect x="3.5" y="2.8" width="3" height="10.4" rx="0.6" fill="currentColor" />
                        <rect x="9.5" y="2.8" width="3" height="10.4" rx="0.6" fill="currentColor" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>

            <nav className={styles.dock} aria-label="Social links">
              {links.map((l) => (
                <a
                  key={l.name}
                  className={styles.dockItem}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${l.name}: ${l.handle}`}
                  title={`${l.name} (${l.handle})`}
                  style={{ '--platform': l.color, '--on-platform': inkFor(l.color) } as CSSProperties}
                >
                  <BrandIcon path={l.icon} size={17} />
                </a>
              ))}
              <span className={styles.dockHint}>
                {live ? '3D Orbit Live' : 'Interactive Links'}
              </span>
            </nav>
          </div>

          <div className={styles.stageWrap}>
            <div className={styles.stage}>
              <OrbitStage onLiveChange={setLive} />
            </div>
          </div>
        </div>

        <svg className={styles.ruler} viewBox={`0 0 12 ${TICKS * 10}`} preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: TICKS + 1 }, (_, i) => (
            <line key={i} x1={i % 5 === 0 ? 0 : 6} x2="12" y1={i * 10} y2={i * 10} />
          ))}
        </svg>

        <p className={styles.scroll} aria-hidden="true">
          <span>Scroll to dive</span>
          <span className={styles.scrollLine} />
        </p>
      </div>
    </section>
  )
}
