import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { games, type Game } from '../content/games'
import { profile } from '../content/profile'
import stats from '../content/stats.json'
import { asset } from '../lib/media'
import { useReveal } from '../lib/reveal'
import { useScrollZoom } from '../lib/useScrollZoom'
import { DevPlaceholder } from './DevPlaceholder'
import styles from './Games.module.css'

type GameStats = {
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
const data = stats as { updated: string | null; games: Record<string, GameStats> }

const whole = new Intl.NumberFormat('en')
const month = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' })

export function hasGames() {
  return games.length > 0
}

export function Games() {
  const [activeIdx, setActiveIdx] = useState(0)
  const [selected, setSelected] = useState<Game | null>(null)
  const dragStart = useRef<number | null>(null)
  const head = useReveal<HTMLDivElement>()
  const zoom = useScrollZoom<HTMLElement>(0.95, 1)

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  if (games.length === 0) {
    return (
      <section id="games" ref={zoom} className={`layer ${styles.section}`} aria-labelledby="games-title" data-scroll-zoom>
        <div className="page">
          <h2 id="games-title" className={styles.title}>
            {profile.games.heading}
          </h2>
          <div className={styles.placeholderWrap}>
            <DevPlaceholder>
              This section is hidden on the live site until you add a game to src/content/games.ts.
            </DevPlaceholder>
          </div>
        </div>
      </section>
    )
  }

  const activeGame = games[activeIdx]
  const activeStats = data.games[String(activeGame.placeId)]

  const cycle = (dir: number) => {
    setActiveIdx((prev) => (prev + dir + games.length) % games.length)
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return
    dragStart.current = e.clientX
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return
    const dx = e.clientX - dragStart.current
    dragStart.current = null
    if (Math.abs(dx) > 40) {
      cycle(dx < 0 ? 1 : -1)
    }
  }

  const likes = activeStats?.likes
    ? Math.round((activeStats.likes.up / (activeStats.likes.up + activeStats.likes.down)) * 100)
    : null

  const facts: { label: string; value: string; highlight?: boolean; title?: string }[] = []
  if (activeStats?.visits != null) facts.push({ label: 'Visits', value: whole.format(activeStats.visits), highlight: true })
  if (activeStats?.favorites != null) facts.push({ label: 'Favourites', value: whole.format(activeStats.favorites) })
  if (likes !== null && activeStats?.likes) {
    facts.push({
      label: 'Rating',
      value: `${likes}%`,
      highlight: true,
      title: `${whole.format(activeStats.likes.up)} likes, ${whole.format(activeStats.likes.down)} dislikes`,
    })
  }
  if (activeStats?.playing != null) facts.push({ label: 'Playing now', value: whole.format(activeStats.playing) })
  if (activeStats?.maxPlayers != null) facts.push({ label: 'Server size', value: `${activeStats.maxPlayers}` })
  if (activeStats?.created) facts.push({ label: 'Released', value: month.format(new Date(activeStats.created)) })

  const url = `https://www.roblox.com/games/${activeGame.placeId}`

  return (
    <section id="games" ref={zoom} className={`layer ${styles.section}`} aria-labelledby="games-title" data-scroll-zoom>
      <div className="page">
        <div ref={head} className={styles.headerRow} data-reveal>
          <div className={styles.header}>
            <p className={styles.eyebrow}>
              <span className={styles.dot} aria-hidden="true" />
              Works &apos;26 · Roblox Portfolio
            </p>
            <h2 id="games-title" className={styles.title}>
              {profile.games.heading}
            </h2>
          </div>

          <ul className={styles.indexList} aria-label="Select game">
            {games.map((g, i) => (
              <li key={g.placeId}>
                <button
                  type="button"
                  className={styles.indexBtn}
                  data-active={i === activeIdx ? 'true' : 'false'}
                  onClick={() => setActiveIdx(i)}
                >
                  <span className={styles.indexNum}>{String(i + 1).padStart(2, '0')}</span>
                  <span>{g.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Interactive 3D Curved Carousel / Drum */}
        <div
          className={styles.carouselStage}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          role="region"
          aria-label="3D Game Showcase Carousel"
        >
          <div className={styles.carouselTrack}>
            {games.map((g, i) => {
              // Shortest circular offset (-1, 0, +1)
              let offset = i - activeIdx
              if (offset > games.length / 2) offset -= games.length
              if (offset < -games.length / 2) offset += games.length
              const isCenter = offset === 0

              return (
                <button
                  key={g.placeId}
                  type="button"
                  className={styles.drumCard}
                  data-center={isCenter ? 'true' : 'false'}
                  onClick={() => (isCenter ? setSelected(g) : setActiveIdx(i))}
                  aria-label={isCenter ? `Inspect ${g.name} in 3D` : `Bring ${g.name} to center`}
                  style={
                    {
                      '--offset': offset,
                      '--abs': Math.abs(offset),
                    } as CSSProperties
                  }
                >
                  <img src={asset(g.thumbnail)} alt={g.thumbnailAlt} width={768} height={432} loading="lazy" />
                  <div className={styles.drumOverlay}>
                    <span className={styles.drumIndex}>{String(i + 1).padStart(2, '0')}</span>
                    <span className={styles.drumTitle}>{g.name}</span>
                    {isCenter && <span className={styles.drumHint}>Click to inspect 3D ↗</span>}
                  </div>
                </button>
              )
            })}
          </div>

          <div className={styles.carouselControls}>
            <button type="button" className={styles.cycleBtn} onClick={() => cycle(-1)} aria-label="Previous game">
              ←
            </button>
            <span className={styles.cyclePill}>Drag or click to cycle · {activeIdx + 1} / {games.length}</span>
            <button type="button" className={styles.cycleBtn} onClick={() => cycle(1)} aria-label="Next game">
              →
            </button>
          </div>
        </div>

        {/* Active Game Detail Panel */}
        <div className={styles.detailPanel}>
          <div className={styles.detailMain}>
            <div className={styles.metaTop}>
              <span className={styles.index}>{String(activeIdx + 1).padStart(2, '0')}</span>
              {activeStats?.studio && (
                <span className={styles.studio}>
                  {activeStats.studioType === 'Group' ? `${activeStats.studio} Group` : activeStats.studio}
                </span>
              )}
              {activeStats?.genre?.length ? <span className={styles.genre}>{activeStats.genre.join(' · ')}</span> : null}
            </div>

            <h3 className={styles.name}>{activeGame.name}</h3>

            {activeGame.did && activeGame.did.length > 0 && (
              <ul className={styles.tags} aria-label="Roles">
                {activeGame.did.map((tag) => (
                  <li key={tag} className={styles.tag}>
                    {tag}
                  </li>
                ))}
              </ul>
            )}

            {activeGame.role && <p className={styles.role}>{activeGame.role}</p>}

            <div className={styles.cardActions}>
              <a className={styles.play} href={url} target="_blank" rel="noopener noreferrer">
                Play on Roblox <span aria-hidden="true">↗</span>
              </a>
              <button type="button" className={styles.inspectBtn} onClick={() => setSelected(activeGame)}>
                Inspect in 3D
              </button>
            </div>
          </div>

          {facts.length > 0 && (
            <dl className={styles.facts}>
              {facts.map((f) => (
                <div key={f.label} className={f.highlight ? styles.factHighlight : undefined}>
                  <dt>{f.label}</dt>
                  <dd title={f.title}>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {selected && <GameModal game={selected} onClose={() => setSelected(null)} />}
    </section>
  )
}

function GameModal({ game: g, onClose }: { game: Game; onClose: () => void }) {
  const s = data.games[String(g.placeId)]
  const url = `https://www.roblox.com/games/${g.placeId}`
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    setTilt({ rx: (0.5 - y) * 9, ry: (x - 0.5) * 11 })
  }

  return (
    <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-labelledby="modal-game-title" onClick={onClose}>
      <div
        className={styles.modalCard}
        onClick={(e) => e.stopPropagation()}
        onMouseMove={onMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{ '--mrx': `${tilt.rx.toFixed(2)}deg`, '--mry': `${tilt.ry.toFixed(2)}deg` } as CSSProperties}
      >
        <button type="button" className={styles.modalClose} onClick={onClose} aria-label="Close preview">
          ✕
        </button>
        <div className={styles.modalMedia}>
          <img src={asset(g.thumbnail)} alt={g.thumbnailAlt} width={768} height={432} />
        </div>
        <div className={styles.modalBody}>
          <div className={styles.modalHead}>
            <div>
              {s?.studio && <p className={styles.modalStudio}>{s.studio} {s.studioType === 'Group' ? 'Group' : ''}</p>}
              <h3 id="modal-game-title" className={styles.modalTitle}>{g.name}</h3>
            </div>
            <a className={styles.play} href={url} target="_blank" rel="noopener noreferrer">
              Play on Roblox <span aria-hidden="true">↗</span>
            </a>
          </div>
          {g.role && <p className={styles.role}>{g.role}</p>}
        </div>
      </div>
    </div>
  )
}
