import { useEffect, useRef, useState } from 'react'
import { profile } from '../../content/profile'
import type { Mode } from '../../lib/modes'
import { useMotion } from '../../lib/motion'
import { webglAvailable } from '../../three/webgl'
import { ModeList } from './ModeList'
import styles from './Picker.module.css'

type Scene = { setMode: (m: Mode) => void; setPointer: (x: number, y: number) => void; setPaused: (p: boolean) => void; dispose: () => void }

/** The view picker: your name over a 3D object, and the four ways to look
 * around. Hovering or focusing a row turns the object into that view's. */
export function Picker({ lastUsed, entrance }: { lastUsed: Mode | null; entrance: boolean }) {
  const { paused, reduced } = useMotion()
  const heading = useRef<HTMLHeadingElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene | null>(null)
  const [preview, setPreview] = useState<Mode>(lastUsed ?? 'gallery')

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!canvas.current || !webglAvailable()) return
    const el = canvas.current
    let cancelled = false
    void import('../../three/pickerScene').then(({ mountPickerScene }) => {
      if (cancelled) return
      scene.current = mountPickerScene(el, lastUsed ?? 'gallery', reduced)
    })
    const onMove = (e: PointerEvent) =>
      scene.current?.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelled = true
      window.removeEventListener('pointermove', onMove)
      scene.current?.dispose()
      scene.current = null
    }
    // Mounted once; preview and motion changes are sent below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => scene.current?.setMode(preview), [preview])
  useEffect(() => scene.current?.setPaused(paused), [paused])

  return (
    <main id="main" className={styles.picker} data-entrance={entrance ? 'true' : 'false'}>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      <section className={styles.intro} aria-label="About this site">
        <h1 className={styles.name}>{profile.name}</h1>
        <p className={styles.line}>{profile.intro}</p>
      </section>
      <section className={styles.choose} aria-labelledby="picker-title">
        <h2 id="picker-title" ref={heading} tabIndex={-1} className={styles.question}>
          {profile.picker.heading}
        </h2>
        <ModeList lastUsed={lastUsed} entrance={entrance} onPreview={setPreview} previewing={preview} />
        <p className={styles.note}>{profile.picker.note}</p>
      </section>
    </main>
  )
}
