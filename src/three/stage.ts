import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { softwareGL } from './webgl'

/* ------------------------------------------------------------------------
   One way to set up every 3D scene on the site.

   - A studio environment map (three's RoomEnvironment, generated on the GPU,
     nothing downloaded) so chrome and foil reflect something real.
   - Filmic tone mapping, sRGB output, pixel ratio capped at 2.
   - A frame loop that only draws when something changed, stops in a hidden
     tab, and freezes time while motion is paused.
   ------------------------------------------------------------------------ */

export const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

export const cssColor = (name: string, fallback: string) => new THREE.Color(cssVar(name, fallback))

/** Called every frame. Return true while something is still moving, so the
 * stage keeps drawing even when motion is paused (springs settling, drags). */
export type FrameFn = (dt: number, time: number) => boolean | void

export type Stage = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  size: { w: number; h: number }
  /** The function drawn each frame. */
  onFrame: (fn: FrameFn) => void
  onResize: (fn: (w: number, h: number) => void) => void
  /** Draw the next n frames even if nothing reports movement. */
  invalidate: (frames?: number) => void
  setPaused: (paused: boolean) => void
  dispose: () => void
}

type Options = {
  fov?: number
  /** Fog colour (CSS variable name), or null for none. */
  fog?: string | null
  fogNear?: number
  fogFar?: number
  exposure?: number
  onContextLost?: () => void
}

export function createStage(canvas: HTMLCanvasElement, opts: Options = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  const software = softwareGL()
  renderer.setPixelRatio(software ? 1 : Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = opts.exposure ?? 1.05

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new RoomEnvironment()
  scene.environment = pmrem.fromScene(envScene, 0.035).texture
  envScene.dispose()
  pmrem.dispose()
  if (opts.fog !== null) {
    scene.fog = new THREE.Fog(cssColor(opts.fog ?? '--scene-fog', '#abb3b7'), opts.fogNear ?? 14, opts.fogFar ?? 40)
  }

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 35, 1, 0.1, 200)
  camera.position.set(0, 0, 12)

  const size = { w: 1, h: 1 }
  let frameFn: FrameFn = () => false
  const resizers: ((w: number, h: number) => void)[] = []
  let dirty = 3
  // In software rendering, nothing moves on its own (see softwareGL).
  let paused = software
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
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)

  const lost = (e: Event) => {
    e.preventDefault()
    opts.onContextLost?.()
  }
  canvas.addEventListener('webglcontextlost', lost)

  let raf = 0
  let last = performance.now()
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (document.hidden) return
    if (!paused) time += dt
    const moving = frameFn(dt, time)
    if (moving || !paused) dirty = Math.max(dirty, 1)
    if (dirty > 0) {
      renderer.render(scene, camera)
      dirty -= 1
    }
  }

  let disposed = false
  // Compile shaders in the background (where supported) before the first
  // frame, instead of stalling the page on the first draw.
  queueMicrotask(() => {
    resize()
    void renderer
      .compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (!disposed) raf = requestAnimationFrame(loop)
      })
  })

  return {
    renderer,
    scene,
    camera,
    size,
    onFrame: (fn) => (frameFn = fn),
    onResize: (fn) => {
      resizers.push(fn)
      if (size.w > 1) fn(size.w, size.h)
    },
    invalidate: (frames = 2) => (dirty = Math.max(dirty, frames)),
    setPaused: (p) => {
      paused = p || software
      dirty = Math.max(dirty, 2)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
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


export { webglAvailable } from './webgl'
