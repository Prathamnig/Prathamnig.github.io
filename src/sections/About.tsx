import type { CSSProperties } from 'react'
import { profile } from '../content/profile'
import { Decode } from '../lib/Decode'
import { SectionHead } from './SectionHead'
import styles from './sections.module.css'

/* About: the lead line lights up word by word as it scrolls through the
   screen (the reading pace follows the visitor's own scroll), then the
   paragraph and the four true numbers, which decode in. */
export function About() {
  const { about, figures } = profile
  const words = about.lead.split(' ')
  return (
    <section id="about" className={styles.section} data-chapter="light" aria-labelledby="about-title">
      <div className="page">
        <SectionHead id="about" title={about.heading} />
        <p className={styles.aboutLead} data-progress="">
          <span className="visually-hidden">{about.lead}</span>
          <span aria-hidden="true">
            {words.map((w, i) => (
              <span key={i} className={styles.aboutWord} style={{ '--w': i / words.length } as CSSProperties}>
                {w}{' '}
              </span>
            ))}
          </span>
        </p>
        <p className={styles.aboutBody} data-reveal="">
          {about.body}
        </p>
        <dl className={styles.figures}>
          {figures.map((f, i) => (
            <div key={f.text} className={styles.figure} data-reveal="" style={{ '--i': i } as CSSProperties}>
              <dt className={styles.figureText}>{f.text}</dt>
              <dd className={styles.figureNum}>
                <Decode text={f.figure} delay={i * 120} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
