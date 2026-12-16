import { useState } from 'react'
import { profile } from '../../content/profile'
import { crafts, work } from '../../content/work'
import { WorkPanel } from '../craft/WorkPanel'
import styles from './content.module.css'

/** About: a lead line, the paragraph and the true numbers. */
export function About() {
  const { about, figures } = profile
  return (
    <div className={styles.about}>
      <p className={styles.aboutLead}>{about.lead}</p>
      <p className={styles.aboutBody}>{about.body}</p>
      <Figures figures={figures} />
    </div>
  )
}

export function Figures({ figures }: { figures: { figure: string; text: string }[] }) {
  return (
    <dl className={styles.figures}>
      {figures.map((f) => (
        <div key={f.text} className={styles.figureItem}>
          <dt className={styles.figure}>{f.figure}</dt>
          <dd className={styles.figureText}>{f.text}</dd>
        </div>
      ))}
    </dl>
  )
}

/** "What I do": one row per craft. A row with work behind it opens. */
export function CraftList() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <ul className={styles.crafts}>
      {crafts.map((c) => {
        const items = work.filter((w) => w.craft === c.id)
        const isOpen = open === c.id
        const body = (
          <>
            <span className={styles.craftName}>{c.name}</span>
            <span className={styles.craftText}>{c.text}</span>
            {items.length > 0 && (
              <span className={styles.craftMore} aria-hidden="true">
                {isOpen ? 'Close' : `${items.length} piece${items.length === 1 ? '' : 's'}`}
              </span>
            )}
          </>
        )
        return (
          <li key={c.id} className={styles.craft}>
            {items.length > 0 ? (
              <button
                type="button"
                className={styles.craftRow}
                aria-expanded={isOpen}
                aria-controls={`work-${c.id}`}
                onClick={() => setOpen(isOpen ? null : c.id)}
              >
                {body}
              </button>
            ) : (
              <div className={styles.craftRow}>{body}</div>
            )}
            {isOpen && <WorkPanel id={`work-${c.id}`} title={c.name} items={items} onClose={() => setOpen(null)} />}
          </li>
        )
      })}
    </ul>
  )
}
