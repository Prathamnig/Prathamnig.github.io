import { useEffect, useRef } from 'react'
import { useMotion } from '../lib/motion'
import { webglAvailable } from '../three/webgl'

/** A small live 3D emblem (the foil marigold). Decorative; draws nothing
 * without WebGL. three.js loads after the page has painted. */
export function Emblem({ className }: { className?: string }) {
  const { paused, reduced } = useMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<{ setPaused: (p: boolean) => void; dispose: () => void } | null>(null)
  const pausedRef = useRef(paused)
  useEffect(() => {
    pausedRef.current = paused
    scene.current?.setPaused(paused)
  }, [paused])

  useEffect(() => {
    // Hidden on small screens (display: none): don't load three.js for it.
    if (!canvas.current || !canvas.current.offsetWidth || !webglAvailable()) return
    const el = canvas.current
    let cancelled = false
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 150))
    const handle = idle(() => {
      void import('../three/emblemScene').then(({ mountEmblem }) => {
        if (cancelled) return
        scene.current = mountEmblem(el, reduced)
        scene.current.setPaused(pausedRef.current)
      })
    })
    return () => {
      cancelled = true
      ;(window.cancelIdleCallback ?? window.clearTimeout)(handle)
      scene.current?.dispose()
      scene.current = null
    }
  }, [reduced])

  return <canvas ref={canvas} className={className} aria-hidden="true" />
}
