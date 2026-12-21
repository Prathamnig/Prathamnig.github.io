import * as THREE from 'three'
import { softwareGL } from './webgl'

/* ------------------------------------------------------------------------
   The renderer and frame loop for the site's 3D scene.

   - Filmic tone mapping, sRGB output, pixel ratio capped (lower on phones).
   - The loop runs only while the canvas is on screen and the tab is
     visible; when nothing is moving it stops drawing altogether.
   - Shaders compile in the background before the first frame.
   ------------------------------------------------------------------------ */

export const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

export const cssColor = (name: string, fallback: string) => new THREE.Color(cssVar(name, fallback))

/** Called every frame. Return true while something is still moving. */
export type FrameFn = (dt: number, time: number) => boolean | void

export type Stage = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  size: { w: number; h: number }
  software: boolean
  onFrame: (fn: FrameFn) => void
  onResize: (fn: (w: number, h: number) => void) => void
  /** Draw at least the next n frames. */
  invalidate: (frames?: number) => void
  /** Paused: time stops (idle motion freezes) but responses still draw. */
  setPaused: (paused: boolean) => void
  /** Inactive: the loop stops completely (off screen). */
  setActive: (active: boolean) => void
  /** Resolves after shaders compiled and the first frame is drawn. */
  ready: Promise<void>
  dispose: () => void
}

export function createStage(canvas: HTMLCanvasElement, opts: { fov?: number; exposure?: number; maxDpr?: number; onContextLost?: () => void } = {}): Stage {
  const software = softwareGL()
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(software ? 1 : Math.min(window.devicePixelRatio, opts.maxDpr ?? 2))
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = opts.exposure ?? 1

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 30, 1, 0.1, 400)
  camera.position.set(0, 0, 12)

  const size = { w: 1, h: 1 }
  let frameFn: FrameFn = () => false
  const resizers: ((w: number, h: number) => void)[] = []
  let dirty = 3
  let paused = software
  let active = true
  let time = 0

  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    size.w = w
    size.h = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    for (const r of resizers) r(w, h)
    dirty = Math.max(dirty, 2)
    kick()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)

  const lost = (e: Event) => {
    e.preventDefault()
    opts.onContextLost?.()
  }
  canvas.addEventListener('webglcontextlost', lost)

  let raf = 0
  let last = 0
  let started = false
  let firstFrame: () => void = () => {}
  const ready = new Promise<void>((r) => (firstFrame = r))

  const loop = (now: number) => {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    if (!paused) time += dt
    const moving = frameFn(dt, time)
    if (moving || !paused) dirty = Math.max(dirty, 1)
    if (dirty > 0) {
      renderer.render(scene, camera)
      dirty -= 1
      firstFrame()
    }
    // Keep looping only while there is something to draw.
    if (active && !document.hidden && (dirty > 0 || moving || !paused)) raf = requestAnimationFrame(loop)
  }
  function kick() {
    if (!started || raf || !active || document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(loop)
  }
  const onVisibility = () => kick()
  document.addEventListener('visibilitychange', onVisibility)

  let disposed = false
  queueMicrotask(() => {
    resize()
    void renderer
      .compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (disposed) return
        started = true
        kick()
      })
  })

  return {
    renderer,
    scene,
    camera,
    size,
    software,
    ready,
    onFrame: (fn) => (frameFn = fn),
    onResize: (fn) => {
      resizers.push(fn)
      if (size.w > 1) fn(size.w, size.h)
    },
    invalidate: (frames = 2) => {
      dirty = Math.max(dirty, frames)
      kick()
    },
    setPaused: (p) => {
      paused = p || software
      dirty = Math.max(dirty, 2)
      kick()
    },
    setActive: (a) => {
      active = a
      if (a) kick()
      else {
        cancelAnimationFrame(raf)
        raf = 0
      }
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', lost)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of mats) {
          for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose()
          mat.dispose()
        }
      })
      scene.environment?.dispose()
      renderer.dispose()
    },
  }
}
