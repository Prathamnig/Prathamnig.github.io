import { useEffect, useRef } from 'react'
import { About, CraftList, Figures } from '../../components/content/Blocks'
import { Contact } from '../../components/content/Contact'
import { ProjectThumb } from '../../components/content/ProjectThumb'
import { Timeline } from '../../components/content/Timeline'
import { Emblem } from '../../components/Emblem'
import { profile } from '../../content/profile'
import { formatMonth, projects, statsUpdated, type Project } from '../../lib/projects'
import styles from './Classic.module.css'

const SECTIONS = [
  { id: 'projects', label: profile.projects.heading },
  { id: 'craft', label: profile.craft.heading },
  { id: 'experience', label: profile.experience.heading },
  { id: 'about', label: profile.about.heading },
  { id: 'contact', label: 'Contact' },
]

/** Classic: one calm page that reads top to bottom. The fallback view, and
 * the best one for screen readers and keyboard users. */
export default function Classic() {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])

  // In-page links scroll without touching the address (which holds the view).
  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  }

  return (
    <div className={styles.classic}>
      <header className={styles.bar}>
        <div className={`page ${styles.barInner}`}>
          <p className={styles.brand}>
            {profile.name}
          </p>
          <nav aria-label="Sections">
            <ul className={styles.nav}>
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} onClick={(e) => go(e, s.id)}>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className={`page ${styles.hero}`} aria-labelledby="classic-title">
          <h1 id="classic-title" ref={title} tabIndex={-1} className={styles.heroTitle}>
            {profile.intro}
          </h1>
          <Emblem className={styles.emblem} />
          <Figures figures={profile.figures} />
        </section>

        <Section id="projects" title={profile.projects.heading} intro={profile.projects.intro}>
          <ul className={styles.projects}>
            {projects.map((p, i) => (
              <li key={p.id} className={i < 3 ? styles.big : undefined}>
                <ProjectEntry project={p} eager={i < 3} />
              </li>
            ))}
          </ul>
          <p className={styles.footnote}>
            {profile.projects.footnote}
            {statsUpdated && ` Numbers from Roblox, updated ${formatMonth(statsUpdated)}.`}
          </p>
        </Section>

        <Section id="craft" title={profile.craft.heading} intro={profile.craft.intro}>
          <CraftList />
        </Section>

        <Section id="experience" title={profile.experience.heading} intro={profile.experience.intro}>
          <Timeline />
        </Section>

        <Section id="about" title={profile.about.heading}>
          <About />
        </Section>

        <Section id="contact" title={profile.contact.heading}>
          <Contact />
        </Section>
      </main>

      <footer className={`page ${styles.footer}`}>
        <p>
          Made by {profile.name} with React and three.js. The source is on{' '}
          <a href="https://github.com/Prathamnig/Prathamnig.github.io" target="_blank" rel="noopener noreferrer">
            GitHub<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          .
        </p>
      </footer>
    </div>
  )
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`page ${styles.section}`} aria-labelledby={`${id}-title`}>
      <div className={styles.sectionHead}>
        <h2 id={`${id}-title`} tabIndex={-1} className={styles.sectionTitle}>
          {title}
        </h2>
        {intro && <p className={styles.sectionIntro}>{intro}</p>}
      </div>
      {children}
    </section>
  )
}

function ProjectEntry({ project: p, eager }: { project: Project; eager: boolean }) {
  return (
    <article className={styles.entry}>
      <ProjectThumb project={p} eager={eager} decorative />
      <div className={styles.entryText}>
        <h3 className={styles.entryTitle}>{p.title}</h3>
        {(p.role || p.status) && (
          <p className={styles.entryMeta}>
            {[p.role, p.status].filter(Boolean).join(', ')}
          </p>
        )}
        <p className={styles.entrySummary}>{p.summary}</p>
        {p.facts.length > 0 && (
          <dl className={styles.entryFacts}>
            {p.facts.slice(0, 2).map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className={styles.entryStack}>
          <span className="visually-hidden">Built with </span>
          {p.stack.join(', ')}
        </p>
        <ul className={styles.entryLinks}>
          {p.links.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                {l.label}
                <span className="visually-hidden"> for {p.title} (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
