import { profile } from '../content/profile'
import { asset } from '../lib/media'
import { useReveal } from '../lib/reveal'
import styles from './About.module.css'

/** About me, then the experience rows with the years set huge. */
export function About() {
  const { about, experience, photo } = profile
  const lead = useReveal<HTMLParagraphElement>()
  return (
    <section id="about" className={styles.section} aria-labelledby="about-title">
      <div className={`page ${styles.grid}`}>
        <h2 id="about-title" className={styles.kicker}>
          {about.heading}
        </h2>
        <figure className={styles.photo}>
          <img src={asset(photo.src)} alt={photo.alt} width={344} height={471} loading="lazy" decoding="async" />
        </figure>
        <div className={styles.copy}>
          <p ref={lead} className={styles.lead} data-reveal>
            {about.lead}
          </p>
          <p className={styles.body}>{about.body}</p>
        </div>
      </div>

      <div id="experience" className="page">
        <h2 className={styles.expTitle}>{experience.heading}</h2>
        <ol className={styles.rows}>
          {experience.rows.map((r) => (
            <li key={r.title} className={styles.row}>
              <span className={styles.years}>
                {r.years}
                <span className={styles.unit}>{r.unit}</span>
              </span>
              <span className={styles.rowTitle}>{r.title}</span>
              <span className={styles.rowText}>{r.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
