import { useState } from 'react'
import { crafts, work, type CraftId } from '../../content/work'
import { profile } from '../../content/profile'
import { DevPlaceholder } from '../DevPlaceholder'
import { Door } from './Door'
import { WorkPanel } from './WorkPanel'
import styles from './Craft.module.css'

export function Craft() {
  const [open, setOpen] = useState<CraftId | null>(null)
  const counts = new Map(crafts.map((c) => [c.id, work.filter((w) => w.craft === c.id).length]))
  const anyWork = work.length > 0
  const openCraft = crafts.find((c) => c.id === open)

  return (
    <section id="craft" className={`on-dark ${styles.section}`} aria-labelledby="craft-title">
      <div className="page">
        <div className={styles.header}>
          <h2 id="craft-title" className={styles.title}>
            {profile.craft.heading}
          </h2>
          {anyWork && <p className={styles.intro}>{profile.craft.intro}</p>}
        </div>

        <ul className={styles.doors}>
          {crafts.map((c) => {
            const count = counts.get(c.id) ?? 0
            const isOpen = open === c.id
            const caption = (
              <span className={styles.caption}>
                <span className={styles.name}>{c.name}</span>
                {c.note && <span className={styles.note}>{c.note}</span>}
              </span>
            )
            return (
              <li key={c.id} className={styles.item}>
                {count > 0 ? (
                  <button
                    type="button"
                    className={styles.doorButton}
                    aria-expanded={isOpen}
                    aria-controls="work-panel"
                    aria-label={`${c.name}${c.note ? `, ${c.note}` : ''}: ${count} piece${count === 1 ? '' : 's'} of work`}
                    onClick={() => setOpen(isOpen ? null : c.id)}
                  >
                    <span className={styles.door}>
                      <Door paint={c.paint} plate={c.plate} open={isOpen} />
                    </span>
                    {caption}
                  </button>
                ) : (
                  <div className={styles.doorStatic}>
                    <span className={styles.door}>
                      <Door paint={c.paint} plate={c.plate} open={false} />
                    </span>
                    {caption}
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {openCraft && (
          <WorkPanel
            id="work-panel"
            title={openCraft.name}
            items={work.filter((w) => w.craft === openCraft.id)}
            onClose={() => setOpen(null)}
          />
        )}

        {!anyWork && (
          <div className={styles.placeholder}>
            <DevPlaceholder>
              No work added yet, so the doors stay shut. Add screenshots, VFX loops, YouTube
              edits, before and after pairs or sounds in src/content/work.ts.
            </DevPlaceholder>
          </div>
        )}
      </div>
    </section>
  )
}
