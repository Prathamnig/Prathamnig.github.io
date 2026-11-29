import { createRoot, extend, useFrame, useThree, type ReconcilerRoot } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  Euler,
  ExtrudeGeometry,
  Fog,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  SRGBColorSpace,
  Shape,
  ShapeGeometry,
  TextureLoader,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Texture,
} from 'three'
import { CAMERA, MEDALLION, RINGS } from './orbitMath'
import { angleDelta, applyPlacements, placeNodes, type Frame, type OrbitNode } from './orbitLayout'
import styles from './World.module.css'

// Register only the three.js classes this scene uses. Using R3F's createRoot
// instead of <Canvas> keeps the rest of three.js out of the download.
extend({ AmbientLight, DirectionalLight, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshMatcapMaterial, MeshStandardMaterial, TorusGeometry })

/** Where the orbit stage sits on the page (at scroll 0) and how big it is. */
export type Stage = { cx: number; cy: number; size: number }

/** Mutable state shared between the DOM controls and the render loop. */
export type OrbitState = {
  phase: number
  targetPhase: number | null
  autoRotate: boolean
  active: number
  dragging: boolean
  pointer: { x: number; y: number }
  tiltEnabled: boolean
  stage: Stage
  /** Restarts the render loop after it has gone quiet (set by the scene). */
  wake: () => void
}

type Props = {
  nodes: OrbitNode[]
  nodeEls: RefObject<(HTMLElement | null)[]>
  nodeLayer: RefObject<HTMLElement | null>
  state: RefObject<OrbitState>
  photoUrl: string
  running: boolean
  reduced: boolean
  onReady: () => void
  onContextLost: () => void
}

const SPEED = 6 // orbit: degrees per second, one full turn a minute
const HALF_FOV = MathUtils.degToRad(CAMERA.fov / 2)

function cssColor(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

/** Yields to the browser so start-up work is spread over several short tasks. */
function idle() {
  return new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 400 })
    else setTimeout(resolve, 16)
  })
}

/** Small seeded random generator, so the stone shaft looks the same on every visit. */
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Polished chrome painted once on a small canvas (a "matcap"), so the rim
 * and rings shine without extra lights or environment maps. */
function chromeMatcap() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const base = g.createRadialGradient(104, 84, 6, 128, 128, 128)
  base.addColorStop(0, '#ffffff')
  base.addColorStop(0.2, cssColor('--silver-300', '#cfcfcf'))
  base.addColorStop(0.55, cssColor('--silver-500', '#9a9a9a'))
  base.addColorStop(0.85, cssColor('--silver-700', '#555555'))
  base.addColorStop(1, '#161616')
  g.fillStyle = base
  g.fillRect(0, 0, 256, 256)
  // A window reflection across the top, like a studio light.
  const band = g.createLinearGradient(0, 36, 0, 108)
  band.addColorStop(0, 'rgba(255,255,255,0)')
  band.addColorStop(0.5, 'rgba(255,255,255,0.5)')
  band.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = band
  g.fillRect(0, 36, 256, 72)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

/** Arch outline: straight sides, semicircular top, centred on the origin. */
function archShape(width: number, height: number) {
  const r = width / 2
  const bottom = -height / 2
  const springLine = height / 2 - r
  const s = new Shape()
  s.moveTo(-r, bottom)
  s.lineTo(r, bottom)
  s.lineTo(r, springLine)
  s.absarc(0, springLine, r, 0, Math.PI, false)
  s.lineTo(-r, bottom)
  return s
}

/** Smooth 3D value noise, seeded: the base of the stone shapes. */
function valueNoise(seed: number) {
  const hash = (x: number, y: number, z: number) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440670441) ^ Math.imul(seed, 144665)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295
  }
  const fade = (t: number) => t * t * (3 - 2 * t)
  return (x: number, y: number, z: number) => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const zi = Math.floor(z)
    const xf = fade(x - xi)
    const yf = fade(y - yi)
    const zf = fade(z - zi)
    const l = (a: number, b: number, t: number) => a + (b - a) * t
    const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz)
    return l(
      l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf),
      l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf),
      zf,
    )
  }
}

/** A weathered stone: a dense icosphere pushed in and out by two layers of
 * noise, with one side sheared flat like a broken face. */
function rockGeometry(seed: number) {
  const noise = valueNoise(seed)
  const geo = new IcosahedronGeometry(1, 3)
  const pos = geo.attributes.position
  const v = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const n1 = noise(v.x * 1.4 + 10, v.y * 1.4 + 20, v.z * 1.4 + 30)
    const n2 = noise(v.x * 3.6 + 40, v.y * 3.6 + 50, v.z * 3.6 + 60)
    let k = 0.78 + n1 * 0.42 + n2 * 0.14
    if (v.x > 0.45) k *= 0.45 / v.x + 0.35 // broken face
    v.multiplyScalar(k)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

type Assets = {
  photo: Texture
  body: BufferGeometry
  face: BufferGeometry
  matcap: CanvasTexture
  rocks: BufferGeometry[]
}

/** Loads the photo and builds the geometry before the first frame, one step
 * per idle moment, so the page stays responsive while the scene starts. */
async function prepareAssets(photoUrl: string): Promise<Assets> {
  const photo = await new TextureLoader().loadAsync(photoUrl)
  // True colours: sRGB texture, and the face material is unlit, fog-free and
  // skips tone mapping, so no light or fog ever tints the face.
  photo.colorSpace = SRGBColorSpace
  photo.anisotropy = 8
  await idle()

  const bevel = 0.05
  const frame = 0.09
  const body = new ExtrudeGeometry(archShape(MEDALLION.width, MEDALLION.height), {
    depth: MEDALLION.depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 32,
  })
  body.translate(0, 0, -(MEDALLION.depth - bevel * 2) / 2)
  await idle()

  const fw = MEDALLION.width - frame * 2
  const fh = MEDALLION.height - frame * 2
  const face = new ShapeGeometry(archShape(fw, fh), 32)
  // ShapeGeometry writes raw x/y into the UVs; map them to 0..1 with a
  // centred "cover" crop so the photo is never stretched.
  const img = photo.image as { width: number; height: number }
  const photoAspect = img.width / img.height
  const faceAspect = fw / fh
  const su = faceAspect < photoAspect ? faceAspect / photoAspect : 1
  const sv = faceAspect < photoAspect ? 1 : photoAspect / faceAspect
  const uv = face.attributes.uv
  const pos = face.attributes.position
  for (let i = 0; i < uv.count; i++) {
    const u = (pos.getX(i) + fw / 2) / fw
    const v = (pos.getY(i) + fh / 2) / fh
    uv.setXY(i, 0.5 + (u - 0.5) * su, 0.5 + (v - 0.5) * sv)
  }
  uv.needsUpdate = true
  await idle()

  const rocks = [rockGeometry(11), rockGeometry(29), rockGeometry(47)]
  return { photo, body, face, matcap: chromeMatcap(), rocks }
}

function dispose(a: Assets) {
  a.photo.dispose()
  a.body.dispose()
  a.face.dispose()
  a.matcap.dispose()
  a.rocks.forEach((r) => r.dispose())
}

/** Pixel focal length for a stage of `size` px: the orbit is drawn as if the
 * camera looked at a square of that size, whatever the window shape. */
const focal = (size: number) => size / 2 / Math.tan(HALF_FOV)

function Medallion({ assets, state, reduced }: { assets: Assets; state: RefObject<OrbitState>; reduced: boolean }) {
  const group = useRef<Group>(null)
  const { photo, body, face, matcap } = assets

  useFrame((_, dt) => {
    const g = group.current
    const s = state.current
    if (!g || !s) return
    // A slight resting angle shows the medallion's thickness even on touch
    // screens; the pointer tilts it further.
    const tilt = s.tiltEnabled && !reduced
    const tx = 0.06 + (tilt ? s.pointer.y * -0.14 : 0)
    const ty = -0.24 + (tilt ? s.pointer.x * 0.2 : 0)
    const k = 1 - Math.exp(-dt * 6)
    g.rotation.x += (tx - g.rotation.x) * k
    g.rotation.y += (ty - g.rotation.y) * k
  })

  return (
    // Starts at the resting angle, so nothing swings into place on load.
    <group ref={group} rotation={[0.06, -0.24, 0]}>
      <mesh geometry={body}>
        <meshMatcapMaterial matcap={matcap} fog={false} />
      </mesh>
      {/* Thin dark seam between photo and rim, like a door's inner moulding. */}
      <mesh geometry={face} position={[0, 0, MEDALLION.depth / 2 + 0.001]} scale={[1.025, 1.018, 1]}>
        <meshBasicMaterial color="#050505" fog={false} />
      </mesh>
      <mesh geometry={face} position={[0, 0, MEDALLION.depth / 2 + 0.003]}>
        <meshBasicMaterial map={photo} toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}

function Rings({ matcap }: { matcap: CanvasTexture }) {
  return (
    <>
      {RINGS.map((r, i) => (
        <group key={i} rotation={[0, 0, MathUtils.degToRad(r.roll)]}>
          <group rotation={[MathUtils.degToRad(r.tilt), 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r.radius, 0.012, 10, 220]} />
              <meshMatcapMaterial matcap={matcap} fog={false} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  )
}

const MAX_ROCKS = 64 // per shape; three shapes

/** The stone shaft: faceted boulders down both sides of the page. Laid out
 * from the window size so they frame the screen edges on any device, and
 * long enough to reach the bottom of the page. */
function Shaft({ assets, state }: { assets: Assets; state: RefObject<OrbitState> }) {
  const meshes = useRef<(InstancedMesh | null)[]>([])
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  // Re-lay the shaft when the page gets taller or shorter (fonts, images).
  const [pageH, setPageH] = useState(() => document.documentElement.scrollHeight)
  useEffect(() => {
    const ro = new ResizeObserver(() => setPageH(document.documentElement.scrollHeight))
    ro.observe(document.body)
    return () => ro.disconnect()
  }, [])
  const material = useMemo(
    () => new MeshStandardMaterial({ color: new Color(cssColor('--stone', '#202020')), roughness: 0.68, metalness: 0.22, flatShading: true }),
    [],
  )

  useLayoutEffect(() => {
    const s = state.current
    if (!s || !size.width) return
    const f = focal(s.stage.size || Math.min(size.width, size.height))
    const halfW = size.width / 2
    const descent = (Math.max(0, pageH - size.height) * CAMERA.z) / f
    const screenH = (size.height * CAMERA.z) / f // window height in world units at the orbit's depth
    const top = screenH * 0.7
    const bottom = -(descent + screenH * 0.9)
    const rand = rng(7)
    const m = new Matrix4()
    const q = new Quaternion()
    const e = new Euler()
    const counts = [0, 0, 0]
    const perScreen = 14
    const total = Math.min(MAX_ROCKS * 3, Math.ceil(((top - bottom) / screenH) * perScreen))
    for (let i = 0; i < total; i++) {
      const y = top - ((i + rand() * 0.8) / total) * (top - bottom)
      const side = i % 2 === 0 ? -1 : 1
      // Around the hero the stones keep to the screen edges, clear of the name and the nav.
      const nearHero = y > -screenH * 0.55
      const front = !nearHero && rand() < 0.12
      const z = front ? 1.5 + rand() * 2 : -1 - rand() * 9
      const depth = CAMERA.z - z
      // Screen position as a share of half the window width, then back to world units.
      const u = front ? 1.05 + rand() * 0.3 : nearHero ? 1.0 + rand() * 0.25 : 0.72 + rand() * 0.48
      const x = (side * u * halfW * depth) / f
      // On-screen size: a tenth to a quarter of the window width; nearer stones a bit bigger.
      const px = size.width * (0.1 + rand() * 0.15) * (front ? 1.8 : 1)
      const r = (px * depth) / f / 2
      q.setFromEuler(e.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI))
      m.compose(new Vector3(x, y, z), q, new Vector3(r * (0.8 + rand() * 0.4), r * (1.1 + rand() * 1.2), r * (0.8 + rand() * 0.4)))
      const which = i % 3
      const mesh = meshes.current[which]
      if (mesh && counts[which] < MAX_ROCKS) {
        mesh.setMatrixAt(counts[which], m)
        counts[which]++
      }
    }
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return
      mesh.count = counts[i]
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    })
    invalidate()
  }, [size.width, size.height, pageH, state, invalidate])

  return (
    <>
      {assets.rocks.map((geo, i) => (
        <instancedMesh
          key={i}
          ref={(m: InstancedMesh | null) => {
            meshes.current[i] = m
          }}
          args={[geo, material, MAX_ROCKS]}
          frustumCulled={false}
        />
      ))}
    </>
  )
}

/** Moves the camera with the page, spins the orbit, and writes the link
 * positions to the DOM every frame. */
function Rig({ nodes, nodeEls, nodeLayer, state, running, reduced, onReady }: Omit<Props, 'photoUrl' | 'onContextLost'>) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const readyFired = useRef(false)
  const camY = useRef<number | null>(null)
  const v = useMemo(() => new Vector3(), [])

  useFrame((_, dt) => {
    const s = state.current
    if (!s || !size.width) return
    const step = Math.min(dt, 0.1)
    const W = size.width
    const H = size.height
    const S = s.stage.size || Math.min(W, H)
    const f = focal(S)

    // Lens: the orbit keeps the size it would have in its own square, and
    // its centre (the principal point) sits on the stage on the page.
    camera.fov = MathUtils.radToDeg(2 * Math.atan(H / 2 / f))
    camera.aspect = W / H
    camera.setViewOffset(W, H, W / 2 - s.stage.cx, H / 2 - s.stage.cy, W, H)

    // Descend with the page: one CSS pixel of scroll moves the orbit's depth
    // exactly one pixel, so the medallion scrolls with its section while
    // nearer and farther stones move faster or slower (the depth effect).
    const target = (-window.scrollY * CAMERA.z) / f
    if (camY.current === null || reduced) camY.current = target
    else camY.current += (target - camY.current) * (1 - Math.exp(-step * 14))
    const settling = Math.abs(target - camY.current) > 0.0005
    camera.position.set(0, camY.current, CAMERA.z)
    camera.updateProjectionMatrix()

    // Orbit
    let spinning = false
    const heroVisible = window.scrollY < H
    if (s.targetPhase !== null) {
      const d = angleDelta(s.phase, s.targetPhase)
      // With motion paused, a keyboard-focused link jumps into view instead of sweeping round.
      if (Math.abs(d) < 0.2 || !s.autoRotate) {
        s.phase = s.targetPhase
        s.targetPhase = null
      } else {
        s.phase += d * (1 - Math.exp(-step * 7))
        spinning = true
      }
    } else if (s.autoRotate && !s.dragging && s.active < 0 && heroVisible) {
      s.phase = (s.phase + SPEED * step) % 360
      spinning = true
    }

    // Project nodes and the medallion with the real camera.
    const proj = (p: { x: number; y: number; z: number }) => {
      v.set(p.x, p.y, p.z).project(camera)
      return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, scale: CAMERA.z / (CAMERA.z - p.z) }
    }
    const hw = MEDALLION.width / 2
    const hh = MEDALLION.height / 2
    const tl = proj({ x: -hw, y: hh, z: MEDALLION.depth / 2 })
    const br = proj({ x: hw, y: -hh, z: MEDALLION.depth / 2 })
    const centre = proj({ x: 0, y: 0, z: 0 })
    const frame: Frame = {
      project: proj,
      medallion: { left: tl.x, top: tl.y, right: br.x, bottom: br.y },
      center: centre,
      bounds: { minX: 0, maxX: W },
    }
    applyPlacements(nodeEls.current ?? [], placeNodes(nodes, s.phase, frame), s.active, frame)

    // Links fade out as the hero scrolls away, and stop catching clicks.
    const layer = nodeLayer.current
    if (layer) {
      const fade = Math.max(0, Math.min(1, 1 - window.scrollY / (H * 0.45)))
      layer.style.opacity = fade.toFixed(3)
      layer.dataset.faded = fade < 0.5 ? 'true' : 'false'
    }

    if (!readyFired.current) {
      readyFired.current = true
      onReady()
    }
    // Keep rendering only while something moves.
    if (running && (settling || spinning || s.dragging || (s.tiltEnabled && heroVisible))) invalidate()
  })

  // Scrolling and resizing restart the loop; so do the DOM controls.
  useEffect(() => {
    const s = state.current
    if (!s) return
    s.wake = () => {
      if (running) invalidate()
    }
    const onScroll = () => s.wake()
    window.addEventListener('scroll', onScroll, { passive: true })
    s.wake()
    return () => {
      window.removeEventListener('scroll', onScroll)
      s.wake = () => {}
    }
  }, [running, invalidate, state])

  return null
}

function Scene(props: Props & { assets: Assets }) {
  return (
    <>
      <ambientLight intensity={0.1} />
      {/* A soft key light from above, and a strong rim light from behind that
          edges the stones in white, the way they catch light in the reference. */}
      <directionalLight position={[3, 7, 5]} intensity={0.9} />
      <directionalLight position={[-4, 3, -7]} intensity={2.6} />
      <directionalLight position={[5, -2, -6]} intensity={1.4} />
      {!props.reduced && <Shaft assets={props.assets} state={props.state} />}
      <Medallion assets={props.assets} state={props.state} reduced={props.reduced} />
      <Rings matcap={props.assets.matcap} />
      <Rig {...props} />
    </>
  )
}

export default function World(props: Props) {
  const { running, photoUrl, reduced } = props
  const layerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null)
  const [assets, setAssets] = useState<Assets | null>(null)
  const [view, setView] = useState({ width: 0, height: 0 })
  // Latest callbacks, so the scene isn't re-rendered just because a parent re-rendered.
  const latest = useRef(props)
  latest.current = props
  const onReady = useMemo(() => () => latest.current.onReady(), [])
  const lost = useRef(() => latest.current.onContextLost())

  // Tell the page if the graphics driver drops the WebGL context.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onLost = (e: Event) => {
      e.preventDefault()
      lost.current()
    }
    canvas.addEventListener('webglcontextlost', onLost)
    return () => canvas.removeEventListener('webglcontextlost', onLost)
  }, [])

  // The renderer is created lazily (below) and removed only on a real unmount.
  // Creating it in a mount effect would make React's development double-mount
  // reuse a root that R3F is still disposing.
  useEffect(
    () => () => {
      root.current?.unmount()
      root.current = null
    },
    [],
  )

  // The layer is 100lvh tall, so it doesn't resize when a phone's address bar
  // slides in and out; only real size changes reach the renderer.
  useLayoutEffect(() => {
    const el = layerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width)
      const height = Math.round(entry.contentRect.height)
      setView((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Load and build everything first, in small steps.
  useEffect(() => {
    let cancelled = false
    let made: Assets | null = null
    prepareAssets(photoUrl).then(
      (a) => {
        made = a
        if (cancelled) dispose(a)
        else setAssets(a)
      },
      () => {
        if (!cancelled) latest.current.onContextLost() // can't load the photo: keep the still version
      },
    )
    return () => {
      cancelled = true
      if (made) dispose(made)
    }
  }, [photoUrl])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !view.width || !assets) return
    if (!root.current) root.current = createRoot(canvas)
    const r = root.current
    let cancelled = false
    const { nodes, nodeEls, nodeLayer, state } = latest.current
    const coarse = window.matchMedia('(pointer: coarse)').matches
    // Each step checks it is still wanted: the scene may have been removed
    // (WebGL lost, or the page left) while it waited for an idle moment.
    const step = async () => {
      await idle()
      if (cancelled || root.current !== r) return
      await r.configure({
        size: { width: view.width, height: view.height, top: 0, left: 0 },
        // Sharp on desktop; a little lighter on phones so scrolling stays smooth.
        dpr: [1, Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2)],
        flat: true, // no tone mapping: the photo keeps its true colours
        frameloop: running ? 'demand' : 'never',
        camera: { position: [0, 0, CAMERA.z], fov: CAMERA.fov, near: 0.1, far: 80 },
        gl: { antialias: true, alpha: true, powerPreference: 'default' },
        scene: { fog: new Fog(cssColor('--black', '#050505'), CAMERA.z + 1, CAMERA.z + 17) },
        onCreated: ({ gl }) => gl.setClearColor(0x000000, 0),
      })
      await idle()
      if (cancelled || root.current !== r) return
      r.render(
        <Scene
          nodes={nodes}
          nodeEls={nodeEls}
          nodeLayer={nodeLayer}
          state={state}
          photoUrl={photoUrl}
          running={running}
          reduced={reduced}
          onReady={onReady}
          onContextLost={lost.current}
          assets={assets}
        />,
      )
    }
    step().catch(() => {
      // Renderer could not start: keep the still version.
      if (!cancelled) latest.current.onContextLost()
    })
    return () => {
      cancelled = true
    }
  }, [view, running, reduced, photoUrl, assets, onReady])

  return createPortal(
    <div ref={layerRef} className={styles.layer} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} tabIndex={-1} />
    </div>,
    document.body,
  )
}
