import { profile } from '../content/profile'
import { FlipTile } from './FlipTile'
import { OrbitStage } from './orbit/OrbitStage'
import styles from './Hero.module.css'

function listSentence(words: string[]) {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

export function Hero() {
  const { hero } = profile
  return (
    <section className={`page ${styles.hero}`} aria-labelledby="hero-title">
      <div className={styles.head}>
        <h1 id="hero-title" className={styles.title}>
          <span className={styles.greeting}>{hero.greeting}</span>{' '}
          <span className={styles.lead}>{hero.lead}</span>{' '}
          <span className={styles.tileWrap}>
            <FlipTile words={hero.tileWords} />
          </span>
          <span className="visually-hidden">{listSentence(hero.tileWords)}.</span>
        </h1>
      </div>

      <div className={styles.body}>
        <p className={styles.intro}>{hero.intro}</p>
        <div className={styles.actions}>
          <a className={styles.primary} href="#contact">
            {hero.primaryAction}
          </a>
          <a className={styles.secondary} href="#craft">
            {hero.secondaryAction}
          </a>
        </div>
      </div>

      {/* After the text in the page order, so keyboard users reach the
          buttons first; CSS places it beside or under the headline. */}
      <div className={styles.stage}>
        <OrbitStage />
      </div>
    </section>
  )
}
