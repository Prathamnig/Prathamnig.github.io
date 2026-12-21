import { useEffect, useRef, useState } from 'react'
import { asset } from '../../lib/media'
import type { Project } from '../../lib/projects'
import styles from './ui.module.css'

/* Skeleton handoff: while a picture downloads, its frame shows a quiet
   skeleton (the shape the picture will fill, with a slow sheen). When the
   picture has actually decoded, the skeleton hands over: the picture wipes
   up through it and settles from a slight zoom, and the skeleton fades out
   underneath. Always 16:9, so nothing on the page moves.

   Projects without a picture get a type poster instead. */

type Props = {
  project: Project
  eager?: boolean
  /** Decorative when the title is printed right beside it. */
  decorative?: boolean
  className?: string
  sizes?: string
}

export function SkeletonImage({ project, eager, decorative, className, sizes }: Props) {
  const img = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const el = img.current
    if (!el) return
    // Already in the cache (onLoad may have fired before React attached it).
    if (el.complete && el.naturalWidth > 0) setLoaded(true)
  }, [])

  if (!project.image) {
    return (
      <div className={`${styles.frame} ${styles.poster} ${className ?? ''}`} aria-hidden="true">
        <span className={styles.posterTitle}>{project.title}</span>
        <span className={styles.posterNote}>{project.status ?? 'No thumbnail on Roblox yet'}</span>
      </div>
    )
  }

  return (
    <div className={`${styles.frame} ${className ?? ''}`} data-loaded={loaded ? 'true' : 'false'}>
      <span className={styles.skeleton} aria-hidden="true" data-loop="" />
      <img
        ref={img}
        src={asset(project.image)}
        alt={decorative ? '' : (project.imageAlt ?? '')}
        width={768}
        height={432}
        sizes={sizes}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onLoad={(e) => {
          const el = e.currentTarget
          // Wait for the decode so the wipe never reveals a blank frame.
          void (el.decode?.() ?? Promise.resolve()).catch(() => undefined).then(() => setLoaded(true))
        }}
        onError={() => setLoaded(true)}
      />
    </div>
  )
}
