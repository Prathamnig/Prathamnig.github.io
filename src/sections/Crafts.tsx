import { useState, type CSSProperties } from 'react'
import { WorkPanel } from '../components/craft/WorkPanel'
import { CraftPlate } from '../components/Plates'
import ui from '../components/ui/ui.module.css'
import { profile } from '../content/profile'
import { crafts, work } from '../content/work'
import { play } from '../lib/sound'
import { SectionHead } from './SectionHead'
import styles from './sections.module.css'

/** What I do: one plate per craft, each with its own line figure that draws
 * itself in. A craft with work behind it opens a panel of that work. */
export function Crafts() {
  const [open, setOpen] = useState<string | null>(null)
  const openCraft = crafts.find((c) => c.id === open)

  return (
    <section id="craft" className={styles.section} data-chapter="light" aria-labelledby="craft-title">
      <div className="page">
        <SectionHead id="craft" title={profile.craft.heading} intro={profile.craft.intro} />
        <ul className={styles.crafts}>
          {crafts.map((c, i) => {
            const items = work.filter((w) => w.craft === c.id)
            return (
              <li key={c.id} className={styles.craft} data-reveal="" style={{ '--i': i % 3 } as CSSProperties}>
                <CraftPlate craft={c.id} className={styles.craftPlate} />
                <h3 className={styles.craftName}>{c.name}</h3>
                <p className={styles.craftText}>{c.text}</p>
                {items.length > 0 && (
                  <button
                    type="button"
                    className={ui.btnGhost}
                    aria-expanded={open === c.id}
                    aria-controls={`work-${c.id}`}
                    onClick={() => {
                      play(open === c.id ? 'close' : 'open')
                      setOpen(open === c.id ? null : c.id)
                    }}
                  >
                    {open === c.id ? 'Close' : `See ${items.length} piece${items.length === 1 ? '' : 's'}`}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {openCraft && (
          <WorkPanel
            id={`work-${openCraft.id}`}
            title={openCraft.name}
            items={work.filter((w) => w.craft === openCraft.id)}
            onClose={() => setOpen(null)}
          />
        )}
      </div>
    </section>
  )
}
