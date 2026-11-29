import { useMemo, useState } from 'react'
import { games } from '../content/games'
import stats from '../content/stats.json'
import { asset } from '../lib/media'
import { DevPlaceholder } from './DevPlaceholder'
import styles from './Games.module.css'

type Stat = { playing: number | null; visits: number | null }
const gameStats = (stats as { updated: string | null; games: Record<string, Stat> }).games
const updated = (stats as { updated: string | null }).updated

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('en')
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** Filter buttons only help once there is enough to filter. */
const MIN_GAMES_FOR_FILTER = 4

export function hasGames() {
  return games.length > 0
}

export function Games() {
  const tags = useMemo(() => [...new Set(games.flatMap((g) => g.did))].sort(), [])
  const [filter, setFilter] = useState<string | null>(null)
  const showFilter = games.length >= MIN_GAMES_FOR_FILTER && tags.length >= 2
  const shown = filter ? games.filter((g) => g.did.includes(filter)) : games
  const anyStats = games.some((g) => gameStats[String(g.placeId)])

  if (games.length === 0) {
    return (
      <section id="games" className={`layer ${styles.section}`} aria-labelledby="games-title">
        <div className="page">
          <h2 id="games-title" className={styles.title}>
            Selected games
          </h2>
          <div className={styles.placeholderWrap}>
            <DevPlaceholder>
              This section is hidden on the live site until you add a game to
              src/content/games.ts. The README explains how.
            </DevPlaceholder>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="games" className={`layer ${styles.section}`} aria-labelledby="games-title">
      <div className="page">
        <div className={styles.header}>
          <h2 id="games-title" className={styles.title}>
            Selected games
          </h2>
          {anyStats && updated && (
            <p className={styles.updated}>
              Player numbers from Roblox, updated {day.format(new Date(updated))}.
            </p>
          )}
        </div>

        {showFilter && (
          <div className={styles.filters} role="group" aria-label="Show games by what I did">
            <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)}>
              All
            </button>
            {tags.map((t) => (
              <button key={t} type="button" aria-pressed={filter === t} onClick={() => setFilter(t)}>
                {t}
              </button>
            ))}
          </div>
        )}

        <ul className={styles.list}>
          {shown.map((g) => {
            const s = gameStats[String(g.placeId)]
            return (
              <li key={g.placeId} className={styles.game}>
                <img
                  className={styles.thumb}
                  src={asset(g.thumbnail)}
                  alt={g.thumbnailAlt}
                  width={768}
                  height={432}
                  loading="lazy"
                  decoding="async"
                />
                <div className={styles.info}>
                  <h3 className={styles.name}>{g.name}</h3>
                  <p className={styles.role}>{g.role}</p>
                  <dl className={styles.facts}>
                    {g.genre && (
                      <div>
                        <dt>Genre</dt>
                        <dd>{g.genre}</dd>
                      </div>
                    )}
                    <div>
                      <dt>What I did</dt>
                      <dd>{g.did.join(', ')}</dd>
                    </div>
                    {s?.playing != null && (
                      <div>
                        <dt>Playing now</dt>
                        <dd>{whole.format(s.playing)}</dd>
                      </div>
                    )}
                    {s?.visits != null && (
                      <div>
                        <dt>Visits</dt>
                        <dd title={whole.format(s.visits)}>{compact.format(s.visits)}</dd>
                      </div>
                    )}
                  </dl>
                  <a
                    className={styles.play}
                    href={`https://www.roblox.com/games/${g.placeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Play on Roblox<span className="visually-hidden">: {g.name} (opens in a new tab)</span>
                  </a>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
