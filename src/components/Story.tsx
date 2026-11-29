import { games } from '../content/games'
import { profile } from '../content/profile'
import stats from '../content/stats.json'
import { asset } from '../lib/media'
import { useReveal } from '../lib/reveal'
import { useScrollZoom } from '../lib/useScrollZoom'
import styles from './Story.module.css'

type GameStats = { visits: number | null }
const all = (stats as { games: Record<string, GameStats> }).games

/** Visits added up across the games in games.ts, straight from Roblox.
 * Null (and hidden) if any game's number is missing, so it's never partial. */
function totalVisits(): number | null {
  if (!games.length) return null
  let sum = 0
  for (const g of games) {
    const v = all[String(g.placeId)]?.visits
    if (typeof v !== 'number') return null
    sum += v
  }
  return sum
}

function compact(n: number) {
  // 3,102,398 → "3.1M+": rounded down, so the figure never overstates.
  if (n >= 1_000_000) return `${Math.floor(n / 100_000) / 10}M+`
  if (n >= 1_000) return `${Math.floor(n / 100) / 10}K+`
  return String(n)
}

/** Past the horizon: editorial intro paired with portrait, then the numbers. */
export function Story() {
  const { story, photo, name } = profile
  const copy = useReveal<HTMLDivElement>()
  const portrait = useReveal<HTMLElement>()
  const grid = useReveal<HTMLUListElement>()
  const zoom = useScrollZoom<HTMLElement>(0.95, 1)
  const visits = totalVisits()
  const figures = [...story.figures]
  if (visits !== null) {
    figures.splice(2, 0, { figure: compact(visits), text: 'visits on games I worked on' })
  }

  return (
    <section id="about" ref={zoom} className={`layer ${styles.section}`} aria-labelledby="about-title" data-scroll-zoom>
      <div className="page">
        <div className={styles.layout}>
          <div ref={copy} className={styles.copy} data-reveal>
            <p className={styles.eyebrow}>
              <span className={styles.dot} aria-hidden="true" />
              About me
            </p>
            <h2 id="about-title" className={styles.lead}>
              {story.lead}
            </h2>
            <p className={styles.body}>{story.body}</p>
          </div>

          <figure ref={portrait} className={styles.portraitWrap} data-reveal>
            <div className={styles.portraitFrame}>
              <img
                src={asset(photo.src)}
                alt={photo.alt}
                width={344}
                height={471}
                loading="lazy"
                decoding="async"
              />
              <span className={styles.portraitBadge} aria-hidden="true">
                @Prathamnig
              </span>
            </div>
            <figcaption className={styles.caption}>
              <span className={styles.captionName}>{name}</span>
              <span className={styles.captionRole}>Roblox Developer &amp; Designer</span>
            </figcaption>
          </figure>
        </div>

        <ul ref={grid} className={styles.figures} data-reveal>
          {figures.map((f, i) => (
            <li key={f.text} className={styles.figure}>
              <span className={styles.figureIndex}>{String(i + 1).padStart(2, '0')}</span>
              <span className={styles.number}>{f.figure}</span>
              <span className={styles.text}>{f.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
