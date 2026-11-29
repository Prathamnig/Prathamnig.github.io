import { useState } from 'react'
import { profile } from '../content/profile'
import { crafts, work } from '../content/work'
import { useReveal } from '../lib/reveal'
import { WorkPanel } from './craft/WorkPanel'
import styles from './Craft.module.css'

/** "What I do": one big row per craft. A row with work behind it opens. */
export function Craft() {
  const [open, setOpen] = useState<string | null>(null)
  const head = useReveal<HTMLDivElement>()
  return (
    <section id="craft" className={styles.section} aria-labelledby="craft-title">
      <div className="page">
        <div ref={head} className={styles.head} data-reveal>
          <h2 id="craft-title" className={styles.title}>
            {profile.craft.heading}
          </h2>
          <p className={styles.intro}>{profile.craft.intro}</p>
        </div>

        <ul className={styles.list}>
          {crafts.map((c) => {
            const items = work.filter((w) => w.craft === c.id)
            const isOpen = open === c.id
            const body = (
              <>
                <span className={styles.name}>{c.name}</span>
                <span className={styles.text}>{c.text}</span>
                {items.length > 0 && (
                  <span className={styles.more} aria-hidden="true">
                    {isOpen ? 'Close' : `${items.length} piece${items.length === 1 ? '' : 's'}`}
                  </span>
                )}
              </>
            )
            return (
              <li key={c.id} className={styles.item}>
                {items.length > 0 ? (
                  <button
                    type="button"
                    className={styles.row}
                    aria-expanded={isOpen}
                    aria-controls={`work-${c.id}`}
                    onClick={() => setOpen(isOpen ? null : c.id)}
                  >
                    {body}
                  </button>
                ) : (
                  <div className={styles.row}>{body}</div>
                )}
                {isOpen && (
                  <WorkPanel id={`work-${c.id}`} title={c.name} items={items} onClose={() => setOpen(null)} />
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
