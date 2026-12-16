import { asset } from '../../lib/media'
import type { Project } from '../../lib/projects'
import styles from './ProjectThumb.module.css'

type Props = {
  project: Project
  /** Load right away (first screen) instead of when scrolled near. */
  eager?: boolean
  className?: string
  /** The picture is decorative when the title is printed right next to it. */
  decorative?: boolean
}

/** A project's picture, or a type poster in its place when Roblox has no
 * thumbnail yet. Always 16:9 so nothing jumps while images load. */
export function ProjectThumb({ project, eager, className, decorative }: Props) {
  if (project.image) {
    return (
      <div className={`${styles.frame} ${className ?? ''}`}>
        <img
          src={asset(project.image)}
          alt={decorative ? '' : (project.imageAlt ?? '')}
          width={768}
          height={432}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
        />
      </div>
    )
  }
  return (
    <div className={`${styles.frame} ${styles.poster} ${className ?? ''}`} aria-hidden="true">
      <span className={styles.posterTitle}>{project.title}</span>
      <span className={styles.posterNote}>{project.status ?? 'No thumbnail yet'}</span>
    </div>
  )
}
