import { useRef, useState } from 'react'
import type { WorkItem } from '../../content/work'
import { asset } from '../../lib/media'
import { useMotion } from '../../lib/motion'
import { BeforeAfter } from './BeforeAfter'
import { Lightbox } from './Lightbox'
import { SfxBoard } from './SfxBoard'
import styles from './WorkPanel.module.css'

type Props = { id: string; title: string; items: WorkItem[]; onClose: () => void }

export function WorkPanel({ id, title, items, onClose }: Props) {
  const images = items.filter((i) => i.kind === 'image')
  const sounds = items.filter((i) => i.kind === 'sound')
  const others = items.filter((i) => i.kind !== 'image' && i.kind !== 'sound')
  const [viewing, setViewing] = useState<number | null>(null)

  return (
    <div id={id} className={styles.panel} role="region" aria-label={`${title} work`}>
      <div className={styles.top}>
        <h3 className={styles.title}>{title}</h3>
        <button type="button" className={styles.close} onClick={onClose}>
          Close door
        </button>
      </div>

      {images.length > 0 && (
        <ul className={styles.grid}>
          {images.map((img, i) => (
            <li key={img.src}>
              <button type="button" className={styles.thumb} onClick={() => setViewing(i)}>
                <img src={asset(img.src)} alt={img.alt} loading="lazy" decoding="async" />
                <span className={styles.thumbTitle}>{img.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {others.map((item) => (
        <figure key={item.title} className={styles.piece}>
          {item.kind === 'loop' && <Loop src={item.src} poster={item.poster} alt={item.alt} />}
          {item.kind === 'youtube' && <YouTube videoId={item.videoId} title={item.title} />}
          {item.kind === 'compare' && (
            <BeforeAfter before={item.before} after={item.after} alt={item.alt} />
          )}
          <figcaption className={styles.caption}>
            <strong>{item.title}</strong>
            {item.caption && <span> {item.caption}</span>}
          </figcaption>
        </figure>
      ))}

      {sounds.length > 0 && <SfxBoard sounds={sounds} />}

      {viewing !== null && (
        <Lightbox images={images} start={viewing} onClose={() => setViewing(null)} />
      )}
    </div>
  )
}

/** A short silent VFX loop. Plays by itself only when motion is allowed. */
function Loop({ src, poster, alt }: { src: string; poster: string; alt: string }) {
  const { paused } = useMotion()
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(!paused)
  return (
    <div className={styles.media}>
      <video
        ref={ref}
        src={asset(src)}
        poster={asset(poster)}
        muted
        loop
        playsInline
        autoPlay={!paused}
        preload="metadata"
        aria-label={alt}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className={styles.mediaButton}
        onClick={() => {
          const v = ref.current
          if (!v) return
          if (v.paused) void v.play()
          else v.pause()
        }}
      >
        {playing ? 'Pause loop' : 'Play loop'}
      </button>
    </div>
  )
}

/** YouTube loads nothing (no cookies, no scripts) until the visitor clicks play. */
function YouTube({ videoId, title }: { videoId: string; title: string }) {
  const [on, setOn] = useState(false)
  const id = encodeURIComponent(videoId)
  if (on) {
    return (
      <div className={styles.media}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    )
  }
  return (
    <div className={styles.media}>
      <button type="button" className={styles.youtube} onClick={() => setOn(true)}>
        <span className={styles.youtubePlay} aria-hidden="true">
          <svg viewBox="0 0 16 16" width="22" height="22">
            <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
          </svg>
        </span>
        <span>Play “{title}”</span>
        <span className={styles.youtubeNote}>Loads YouTube</span>
      </button>
    </div>
  )
}
