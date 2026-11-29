import { profile } from '../content/profile'
import styles from './About.module.css'

export function About() {
  const { about } = profile
  return (
    <section id="about" className={`on-dark ${styles.section}`} aria-labelledby="about-title">
      <div className={`page ${styles.grid}`}>
        <div className={styles.intro}>
          <h2 id="about-title" className={styles.title}>
            {about.heading}
          </h2>
          <p className={styles.summary}>{about.summary}</p>
        </div>
        <ul className={styles.figures}>
          {about.figures.map((f) => (
            <li key={f.text} className={styles.figure}>
              <p className={styles.number}>
                {f.figure}
                <span className={styles.unit}> {f.unit}</span>
              </p>
              <p className={styles.text}>{f.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
