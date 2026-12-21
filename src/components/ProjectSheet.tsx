import { findProject, formatMonth, statsUpdated } from '../lib/projects'
import { play } from '../lib/sound'
import styles from './ProjectSheet.module.css'
import { Sheet } from './Sheet'
import { LiquidHeart } from './ui/LiquidHeart'
import { SkeletonImage } from './ui/SkeletonImage'
import ui from './ui/ui.module.css'

/** Everything about one project, in a sheet: picture, what it is, the
 * numbers, what it's built with and where to find it. */
export function ProjectSheet({ id, open, onClose }: { id: string | null; open: boolean; onClose: () => void }) {
  const project = id ? findProject(id) : undefined
  return (
    <Sheet open={open} onClose={onClose} title={project?.title ?? 'Project'} showTitle={false}>
      {project && (
        <article className={styles.detail}>
          <SkeletonImage project={project} eager />
          <div className={styles.head}>
            <div>
              {(project.role || project.status) && (
                <p className={styles.tags}>{[project.role, project.status].filter(Boolean).join(', ')}</p>
              )}
              <h3 className={styles.title}>{project.title}</h3>
            </div>
            <LiquidHeart id={project.id} title={project.title} size="lg" />
          </div>
          <p className={styles.summary}>{project.summary}</p>

          {project.facts.length > 0 && (
            <dl className={styles.facts}>
              {project.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className={styles.stackRow}>
            <h4 className={styles.small}>Built with</h4>
            <ul className={styles.stack}>
              {project.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <ul className={styles.actions}>
            {project.links.map((l, i) => (
              <li key={l.url}>
                <a className={i === 0 ? ui.btn : ui.btnGhost} href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => play('tick')}>
                  {l.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>

          {project.kind === 'game' && statsUpdated && project.facts.length > 0 && (
            <p className={styles.footnote}>Numbers from Roblox, updated {formatMonth(statsUpdated)}.</p>
          )}
        </article>
      )}
    </Sheet>
  )
}
