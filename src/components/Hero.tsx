import { useEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'
import { useMotion } from '../lib/motion'
import { OrbitStage } from './orbit/OrbitStage'
import styles from './Hero.module.css'

/** Splits a line into letters that rise in one after another. */
function Letters({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <span className={styles.mask} aria-hidden="true">
      {[...text].map((ch, i) => (
        <span
          key={i}
          className={styles.letter}
          style={{ transitionDelay: `${delay + i * 0.035}s` }}
        >
          {ch === ' ' ? ' ' : ch}
        </span>
      ))}
    </span>
  )
}

export function Hero() {
  const { hero } = profile
  const { paused, setPaused, reduced } = useMotion()
  const [touch, setTouch] = useState(false)
  const section = useRef<HTMLElement>(null)

  useEffect(() => {
    setTouch(window.matchMedia('(hover: none)').matches)
  }, [])

  // Scroll: the headline drifts up and the stage sinks a little.
  useEffect(() => {
    if (reduced) return
    const el = section.current
    if (!el) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, window.innerHeight)
        el.style.setProperty('--scroll', String(y / window.innerHeight))
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [reduced])

  return (
    <section ref={section} id="top" className={styles.hero} aria-labelledby="hero-title">
      <h1 id="hero-title" className={styles.title}>
        <span className="visually-hidden">
          {hero.lineOne} {hero.lineTwo}. {profile.name}, {hero.cornerTop.toLowerCase()}.
        </span>
        <span className={styles.lineOne}>
          <Letters text={hero.lineOne} delay={0.1} />
        </span>
        <span className={styles.lineTwo}>
          <Letters text={hero.lineTwo} delay={0.35} />
        </span>
      </h1>

      <div className={styles.stage}>
        <OrbitStage />
      </div>

      <div className={styles.cornerLeft}>
        <p className={styles.cornerText}>
          {hero.cornerTop}
          <br />
          {hero.cornerBottom}
        </p>
        <a className={styles.down} href="#games" aria-label="Scroll to my games">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M6 6l12 12M18 9v9H9" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </a>
      </div>

      <div className={styles.cornerRight}>
        <p className={styles.blurb}>{hero.blurb}</p>
        <ul className={styles.list}>
          {hero.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className={styles.motion}>
        <button type="button" className={styles.pause} aria-pressed={paused} onClick={() => setPaused(!paused)}>
          <span className={styles.pauseIcon} data-paused={paused ? 'true' : 'false'} aria-hidden="true" />
          {paused ? 'Play motion' : 'Pause motion'}
        </button>
        <p className={styles.hint}>{touch ? hero.orbitHintTouch : hero.orbitHintPointer}</p>
      </div>
    </section>
  )
}
