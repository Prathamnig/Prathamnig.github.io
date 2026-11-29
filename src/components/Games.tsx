import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { games, type Game } from '../content/games'
import { profile } from '../content/profile'
import stats from '../content/stats.json'
import { asset } from '../lib/media'
import { useReveal } from '../lib/reveal'
import { DevPlaceholder } from './DevPlaceholder'
import styles from './Games.module.css'

type Stat = {
  studio: string | null
  studioType: string | null
  genre: string[]
  maxPlayers: number | null
  created: string | null
  updated: string | null
  visits: number | null
  playing: number | null
  favorites: number | null
  likes: { up: number; down: number } | null
}

const allStats = (stats as { updated: string | null; games: Record<string, Stat> }).games
const statsUpdated = (stats as { updated: string | null }).updated

export function hasGames() {
  return games.length > 0
}

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('en')
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function statFor(g: Game): Stat | undefined {
  return allStats[String(g.placeId)]
}

function playUrl(g: Game) {
  return `https://www.roblox.com/games/${g.placeId}`
}

function credit(g: Game, s?: Stat) {
  if (g.ownedByMe) return 'My own game'
  const studio = s?.studio ?? 'a studio'
  return g.studioRole ? `${studio}, ${g.studioRole.toLowerCase()}` : studio
}

/** The picture, or the name set large when Roblox has no picture yet. */
function Thumb({ g, eager = false }: { g: Game; eager?: boolean }) {
  if (g.thumbnail) {
    return (
      <img
        className={styles.img}
        src={asset(g.thumbnail)}
        alt={g.thumbnailAlt ?? ''}
        width={768}
        height={432}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
    )
  }
  return (
    <div className={styles.noImg} role="img" aria-label={`${g.name} has no thumbnail yet`}>
      <span>{g.name}</span>
    </div>
  )
}

function Facts({ s }: { s?: Stat }) {
  const rating = s?.likes ? Math.round((s.likes.up / (s.likes.up + s.likes.down)) * 100) : null
  const rows: [string, string][] = []
  if (s?.visits != null) rows.push(['Visits', compact.format(s.visits)])
  if (s?.favorites != null) rows.push(['Favourites', compact.format(s.favorites)])
  if (rating != null) rows.push(['Liked by', `${rating}%`])
  if (s?.playing != null) rows.push(['Playing now', full.format(s.playing)])
  if (!rows.length) return null
  return (
    <dl className={styles.facts}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A card that leans toward the pointer, like a game cartridge in your hand. */
function TiltCard({ g, eager }: { g: Game; eager?: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const s = statFor(g)
  const onMove = (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`)
  }
  const onLeave = () => {
    ref.current?.style.setProperty('--rx', '0deg')
    ref.current?.style.setProperty('--ry', '0deg')
  }
  const genre = s?.genre?.join(', ')
  return (
    <article ref={ref} className={styles.card} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className={styles.media}>
        <Thumb g={g} eager={eager} />
        <span className={styles.shine} aria-hidden="true" />
      </div>
      <div className={styles.cardBody}>
        <p className={styles.credit}>{credit(g, s)}</p>
        <h3 className={styles.cardTitle}>{g.name}</h3>
        {(genre || g.note) && (
          <p className={styles.genre}>
            {genre}
            {genre && g.note ? '. ' : ''}
            {g.note}
          </p>
        )}
        <Facts s={s} />
        <a className={styles.play} href={playUrl(g)} target="_blank" rel="noopener noreferrer">
          Play on Roblox
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      </div>
    </article>
  )
}

type Filter = 'all' | 'mine' | 'studio'

export function Games() {
  const { games: copy } = profile
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState(0)
  const head = useReveal<HTMLDivElement>()

  if (!hasGames()) {
    return (
      <section id="games" className={`page ${styles.section}`}>
        <DevPlaceholder>No games yet. Add one in src/content/games.ts.</DevPlaceholder>
      </section>
    )
  }

  const mine = games.filter((g) => g.ownedByMe).length
  const showFilter = mine > 0 && mine < games.length && games.length >= 5
  const list = games.filter((g) => (filter === 'all' ? true : filter === 'mine' ? g.ownedByMe : !g.ownedByMe))
  const current = list[Math.min(selected, list.length - 1)]
  const totalVisits = games.reduce((sum, g) => sum + (statFor(g)?.visits ?? 0), 0)

  return (
    <section id="games" className={styles.section} aria-labelledby="games-title">
      <div className="page">
        <div ref={head} className={styles.head} data-reveal>
          <h2 id="games-title" className={styles.title}>
            {copy.heading}
            <sup className={styles.count}>{games.length}</sup>
          </h2>
          <div className={styles.headSide}>
            <p className={styles.intro}>{copy.intro}</p>
            {totalVisits > 0 && (
              <p className={styles.total}>
                <strong>{compact.format(totalVisits)}</strong> visits across these games
              </p>
            )}
          </div>
        </div>

        {showFilter && (
          <div className={styles.filter} role="group" aria-label="Show games">
            {(
              [
                ['all', 'All'],
                ['studio', 'Studio games'],
                ['mine', 'My account'],
              ] as [Filter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => {
                  setFilter(id)
                  setSelected(0)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Desktop: an index of names, with the chosen game shown large. */}
        <div className={styles.split}>
          <div className={styles.preview}>{current && <TiltCard key={current.placeId} g={current} eager />}</div>
          <ol className={styles.index} aria-label="Game list">
            {list.map((g, i) => {
              const s = statFor(g)
              return (
                <li key={g.placeId}>
                  <button
                    type="button"
                    className={styles.row}
                    aria-pressed={current?.placeId === g.placeId}
                    onClick={() => setSelected(i)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setSelected(i)}
                    onFocus={() => setSelected(i)}
                  >
                    <span className={styles.rowName}>{g.name}</span>
                    <span className={styles.rowMeta}>
                      {s?.visits != null ? `${compact.format(s.visits)} visits` : credit(g, s)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>

        {/* Phone and tablet: every game as a card, swiped sideways. */}
        <ul className={styles.rail} aria-label="Games">
          {list.map((g) => (
            <li key={g.placeId}>
              <TiltCard g={g} />
            </li>
          ))}
        </ul>

        <p className={styles.footnote}>
          {copy.footnote}
          {statsUpdated && <> Numbers last updated {dateFmt.format(new Date(statsUpdated))}.</>}
        </p>
      </div>
    </section>
  )
}
