import { formatMonth, statsUpdated, type Project } from '../../lib/projects'
import { ProjectThumb } from './ProjectThumb'
import styles from './content.module.css'

/** Everything about one project: picture, what it is, what it's built with,
 * the numbers and where to find it. Used in every view's detail sheet. */
export function ProjectDetail({ project }: { project: Project }) {
  return (
    <article className={styles.detail}>
      <ProjectThumb project={project} eager />
      <div className={styles.detailHead}>
        <h3 className={styles.detailTitle}>{project.title}</h3>
        {(project.role || project.status) && (
          <p className={styles.tags}>
            {project.role && <span className={styles.tag}>{project.role}</span>}
            {project.status && <span className={`${styles.tag} ${styles.tagWarm}`}>{project.status}</span>}
          </p>
        )}
      </div>
      <p className={styles.summary}>{project.summary}</p>

      {project.facts.length > 0 && (
        <dl className={styles.facts}>
          {project.facts.map((f) => (
            <div key={f.label} className={styles.fact}>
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
            <a
              className={i === 0 ? styles.primary : styles.secondary}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
            >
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
  )
}
