import { useState } from 'react'
import { profile } from '../content/profile'
import { useMotion } from '../lib/motion'
import { FlipTile } from './FlipTile'
import { OrbitStage } from './orbit/OrbitStage'
import styles from './Hero.module.css'

function listSentence(words: string[]) {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

export function Hero() {
  const { hero } = profile
  const { paused, setPaused } = useMotion()
  const [live, setLive] = useState(false)

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.centre}>
        {/* The giant name sits behind the 3D medallion, which passes in front of it. */}
        <h1 id="hero-title" className={styles.giant}>
          <span aria-hidden="true">{hero.giant}</span>
          <span className="visually-hidden">
            {hero.greeting} {hero.role}. {hero.lead} {listSentence(hero.tileWords)}.
          </span>
        </h1>
        <OrbitStage onLiveChange={setLive} />
      </div>

      <div className={`page ${styles.bottom}`}>
        <div className={styles.intro}>
          <p className={styles.role}>{hero.role}</p>
          <p className={styles.lead} aria-hidden="true">
            <span className={styles.leadWords}>{hero.lead}</span> <FlipTile words={hero.tileWords} />
          </p>
          <p className={styles.text}>{hero.intro}</p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#contact">
              {hero.primaryAction}
            </a>
            <a className={styles.secondary} href="#craft">
              {hero.secondaryAction}
            </a>
          </div>
        </div>

        <div className={styles.controls}>
          <p className={styles.hint}>
            <span className={styles.hintPointer}>{live ? hero.orbitHintPointer : hero.orbitHintStill}</span>
            <span className={styles.hintTouch}>{hero.orbitHintTouch}</span>
          </p>
          <div className={styles.controlRow}>
            <button type="button" className={styles.pause} onClick={() => setPaused(!paused)}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                {paused ? (
                  <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
                ) : (
                  <>
                    <rect x="3.5" y="2.8" width="3" height="10.4" rx="0.6" fill="currentColor" />
                    <rect x="9.5" y="2.8" width="3" height="10.4" rx="0.6" fill="currentColor" />
                  </>
                )}
              </svg>
              {paused ? 'Play motion' : 'Pause motion'}
            </button>
            <p className={styles.scroll} aria-hidden="true">
              <span className={styles.scrollLine} />
              {hero.scrollHint}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
