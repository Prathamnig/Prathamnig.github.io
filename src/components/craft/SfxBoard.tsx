import { useEffect, useRef, useState } from 'react'
import { asset } from '../../lib/media'
import styles from './SfxBoard.module.css'

type Sound = { title: string; src: string; caption?: string }

/** My own sound effects. Nothing plays until clicked, and only one at a time.
 * The files load quietly when the board opens, so a click starts instantly. */
export function SfxBoard({ sounds }: { sounds: Sound[] }) {
  const players = useRef(new Map<string, HTMLAudioElement>())
  const current = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    const map = players.current
    for (const s of sounds) {
      if (map.has(s.src)) continue
      const a = new Audio()
      a.preload = 'auto'
      a.src = asset(s.src)
      a.addEventListener('ended', () => {
        if (current.current === a) current.current = null
        setPlaying((p) => (p === s.src ? null : p))
      })
      map.set(s.src, a)
    }
    return () => {
      for (const a of map.values()) a.pause()
      current.current = null
    }
  }, [sounds])

  const stop = () => {
    const a = current.current
    if (a) {
      a.pause()
      a.currentTime = 0
    }
    current.current = null
    setPlaying(null)
  }

  const play = (s: Sound) => {
    stop()
    setFailed(null)
    const a = players.current.get(s.src)
    if (!a) return
    current.current = a
    a.currentTime = 0
    setPlaying(s.src)
    a.play().catch(() => {
      if (current.current !== a) return
      current.current = null
      setPlaying(null)
      setFailed(s.title)
    })
  }

  return (
    <div className={styles.board}>
      <h4 className={styles.title}>Sound effects</h4>
      <ul className={styles.list}>
        {sounds.map((s) => {
          const on = playing === s.src
          return (
            <li key={s.src} className={styles.row}>
              <button
                type="button"
                className={styles.play}
                data-on={on ? 'true' : 'false'}
                onClick={() => (on ? stop() : play(s))}
              >
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
                  {on ? (
                    <rect x="3.5" y="3.5" width="9" height="9" rx="1" fill="currentColor" />
                  ) : (
                    <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
                  )}
                </svg>
                <span className="visually-hidden">{on ? 'Stop' : 'Play'} </span>
                {s.title}
              </button>
              {s.caption && <span className={styles.caption}>{s.caption}</span>}
            </li>
          )
        })}
      </ul>
      <p className={styles.status} aria-live="polite">
        {playing && `Playing ${sounds.find((s) => s.src === playing)?.title}`}
        {failed && `Couldn't play ${failed}. Check the file in public/sfx/.`}
      </p>
    </div>
  )
}
