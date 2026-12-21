import { useEffect, useRef, type CSSProperties } from 'react'
import { LiquidHeart } from '../components/ui/LiquidHeart'
import { Magnetic } from '../components/ui/Magnetic'
import { SkeletonImage } from '../components/ui/SkeletonImage'
import ui from '../components/ui/ui.module.css'
import { games } from '../content/games'
import { profile } from '../content/profile'
import { Decode } from '../lib/Decode'
import { formatMonth, projects, statsUpdated } from '../lib/projects'
import { useSite } from '../lib/site'
import { play } from '../lib/sound'
import { SectionHead } from './SectionHead'
import styles from './sections.module.css'

/* The featured games as a stack of plates. Each one sticks under the nav
   while the next slides over it; the one being covered sinks back and dims,
   so the stack reads as depth rather than a list. The biggest number on
   each plate is its real visit count from Roblox. */

const featuredIds = new Set(games.filter((g) => g.featured).map((g) => `game-${g.placeId}`))
const featured = projects.filter((p) => featuredIds.has(p.id))

export function Games() {
  const { openProject } = useSite()
  const list = useRef<HTMLOListElement>(null)

  // Sink each plate as the next one covers it.
  useEffect(() => {
    const ol = list.current
    if (!ol || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const items = Array.from(ol.children) as HTMLElement[]
    let raf = 0
    let on = false
    const update = () => {
      raf = 0
      const vh = innerHeight
      items.forEach((el, i) => {
        const next = items[i + 1]
        if (!next) return
        const d = next.getBoundingClientRect().top - el.getBoundingClientRect().top
        const t = Math.min(1, Math.max(0, 1 - d / (vh * 0.85)))
        el.style.setProperty('--sink', t.toFixed(4))
      })
    }
    const onScroll = () => {
      if (on && !raf) raf = requestAnimationFrame(update)
    }
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting
      onScroll()
    })
    io.observe(ol)
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <section id="games" className={styles.section} data-chapter="dark" aria-labelledby="games-title">
      <div className="page">
        <SectionHead id="games" title="Games" intro={profile.projects.intro} />
      </div>

      <ol ref={list} className={`page ${styles.stack}`}>
        {featured.map((p, i) => {
          const visits = p.facts.find((f) => f.label === 'Visits')
          const rest = p.facts.filter((f) => f.label !== 'Visits')
          return (
            <li key={p.id} className={styles.plateItem} style={{ '--n': i } as CSSProperties}>
              <article className={styles.plate} aria-labelledby={`${p.id}-name`}>
                <div className={styles.plateMedia} data-reveal="mask">
                  <SkeletonImage project={p} eager={i === 0} decorative sizes="(min-width: 900px) 55vw, 100vw" />
                </div>
                <div className={styles.plateText}>
                  <p className={styles.plateRole}>
                    {[p.role, p.status].filter(Boolean).join(', ')}
                  </p>
                  <h3 id={`${p.id}-name`} className={styles.plateTitle}>
                    {p.title}
                  </h3>
                  {visits && (
                    <p className={styles.plateStat}>
                      <Decode className={styles.plateStatFigure} text={visits.value} />
                      <span className={styles.plateStatLabel}>visits on Roblox</span>
                    </p>
                  )}
                  {rest.length > 0 && (
                    <dl className={styles.plateFacts}>
                      {rest.map((f) => (
                        <div key={f.label}>
                          <dt>{f.label}</dt>
                          <dd>{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <div className={styles.plateActions}>
                    <Magnetic>
                      <a className={ui.btn} href={p.links[0].url} target="_blank" rel="noopener noreferrer" onClick={() => play('tick')}>
                        <span data-magnetic-label="">
                          {p.links[0].label}
                          <span className="visually-hidden">: {p.title} (opens in a new tab)</span>
                        </span>
                      </a>
                    </Magnetic>
                    <button
                      type="button"
                      className={ui.btnGhost}
                      onClick={() => openProject(p.id)}
                      aria-haspopup="dialog"
                    >
                      Details<span className="visually-hidden"> about {p.title}</span>
                    </button>
                    <LiquidHeart id={p.id} title={p.title} />
                  </div>
                </div>
              </article>
            </li>
          )
        })}
      </ol>
      {statsUpdated && (
        <p className={`page ${styles.footnote}`}>Numbers from Roblox, updated {formatMonth(statsUpdated)}.</p>
      )}
    </section>
  )
}
