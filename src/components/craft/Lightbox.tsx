import { useEffect, useRef, useState } from 'react'
import { asset } from '../../lib/media'
import styles from './Lightbox.module.css'

type Img = { src: string; alt: string; title: string; caption?: string }

/** Full-size screenshot viewer. Native <dialog>: Esc closes it, focus stays
 * inside, and focus returns to the thumbnail afterwards. Arrow keys move. */
export function Lightbox({ images, start, onClose }: { images: Img[]; start: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [i, setI] = useState(start)
  const img = images[i]
  const many = images.length > 1

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  const go = (step: number) => setI((n) => (n + step + images.length) % images.length)

  return (
    <dialog
      ref={ref}
      className={`on-dark ${styles.dialog}`}
      aria-label={img.title}
      onClose={onClose}
      onKeyDown={(e) => {
        if (!many) return
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close()
      }}
    >
      <div className={styles.inner}>
        <img src={asset(img.src)} alt={img.alt} className={styles.image} />
        <div className={styles.bar}>
          <p className={styles.text}>
            <strong>{img.title}</strong>
            {img.caption && <span> {img.caption}</span>}
            {many && (
              <span className={styles.count}>
                {' '}
                ({i + 1} of {images.length})
              </span>
            )}
          </p>
          <div className={styles.buttons}>
            {many && (
              <>
                <button type="button" onClick={() => go(-1)}>
                  Previous
                </button>
                <button type="button" onClick={() => go(1)}>
                  Next
                </button>
              </>
            )}
            <button type="button" autoFocus onClick={() => ref.current?.close()}>
              Close
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
