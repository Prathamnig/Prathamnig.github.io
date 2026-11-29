import { createRoot, extend, useFrame, useThree, type ReconcilerRoot } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import {
  CanvasTexture,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshMatcapMaterial,
  SRGBColorSpace,
  Shape,
  ShapeGeometry,
  TextureLoader,
  type BufferGeometry,
  type Texture,
  TorusGeometry,
} from 'three'
import { CAMERA, MEDALLION, RINGS } from './orbitMath'
import { angleDelta, applyPlacements, placeNodes, type OrbitNode, type Room } from './orbitLayout'

// Register only the three.js classes this scene uses. Using R3F's createRoot
// instead of <Canvas> keeps the rest of three.js out of the download.
extend({ Group, Mesh, MeshBasicMaterial, MeshMatcapMaterial, TorusGeometry })

/** Mutable state shared between the DOM controls and the render loop. */
export type OrbitState = {
  phase: number
  targetPhase: number | null
  autoRotate: boolean
  active: number
  dragging: boolean
  pointer: { x: number; y: number }
  tiltEnabled: boolean
  size: number
  room: Room
  /** Restarts the render loop after it has gone quiet (set by the scene). */
  wake: () => void
}

type Props = {
  nodes: OrbitNode[]
  nodeEls: RefObject<(HTMLElement | null)[]>
  state: RefObject<OrbitState>
  photoUrl: string
  running: boolean
  size: number
  onReady: () => void
  onContextLost: () => void
}

const SPEED = 6 // degrees per second: one full turn a minute

function cssColor(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

/** A polished-brass look painted once on a small canvas (a "matcap"), so the
 * rim and rings shine without lights or environment maps. Colours come from
 * the brass tokens in tokens.css. */
function brassMatcap() {
  const hi = cssColor('--brass-300', '#e7cd88')
  const mid = cssColor('--brass-500', '#c6a04b')
  const lo = cssColor('--brass-700', '#8c6c2a')
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const base = g.createRadialGradient(100, 86, 8, 128, 128, 128)
  base.addColorStop(0, '#fff6dc')
  base.addColorStop(0.18, hi)
  base.addColorStop(0.55, mid)
  base.addColorStop(0.86, lo)
  base.addColorStop(1, '#3c2c10')
  g.fillStyle = base
  g.fillRect(0, 0, 256, 256)
  // A soft window reflection across the top, like a studio light.
  const band = g.createLinearGradient(0, 40, 0, 110)
  band.addColorStop(0, 'rgba(255,248,225,0)')
  band.addColorStop(0.5, 'rgba(255,248,225,0.45)')
  band.addColorStop(1, 'rgba(255,248,225,0)')
  g.fillStyle = band
  g.fillRect(0, 40, 256, 70)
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

/** Yields to the browser so start-up work is spread over several short tasks. */
function idle() {
  return new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 400 })
    else setTimeout(resolve, 16)
  })
}

type Assets = { photo: Texture; body: BufferGeometry; face: BufferGeometry; matcap: CanvasTexture }

/** Loads the photo and builds the medallion before the scene first draws,
 * one step per idle moment, so the page stays responsive while it starts. */
async function prepareAssets(photoUrl: string): Promise<Assets> {
  const photo = await new TextureLoader().loadAsync(photoUrl)
  // The photo must keep its real colours: mark it as sRGB; the face
  // material is unlit and skips tone mapping.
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
  return { photo, body, face, matcap: brassMatcap() }
}

function Medallion({ assets, state }: { assets: Assets; state: RefObject<OrbitState> }) {
  const group = useRef<Group>(null)
  const { photo, body, face, matcap } = assets

  useFrame((_, dt) => {
    const g = group.current
    const s = state.current
    if (!g || !s) return
    // A slight resting angle shows the medallion's thickness even on touch
    // screens; the pointer tilts it further.
    const tx = 0.06 + (s.tiltEnabled ? s.pointer.y * -0.14 : 0)
    const ty = -0.24 + (s.tiltEnabled ? s.pointer.x * 0.2 : 0)
    const k = 1 - Math.exp(-dt * 6)
    g.rotation.x += (tx - g.rotation.x) * k
    g.rotation.y += (ty - g.rotation.y) * k
  })

  return (
    // Starts at the resting angle, so nothing swings into place on load.
    <group ref={group} rotation={[0.06, -0.24, 0]}>
      <mesh geometry={body}>
        <meshMatcapMaterial matcap={matcap} />
      </mesh>
      {/* Thin dark seam between photo and rim, like a door's inner moulding. */}
      <mesh geometry={face} position={[0, 0, MEDALLION.depth / 2 + 0.001]} scale={[1.025, 1.018, 1]}>
        <meshBasicMaterial color="#1c1915" />
      </mesh>
      <mesh geometry={face} position={[0, 0, MEDALLION.depth / 2 + 0.003]}>
        <meshBasicMaterial map={photo} toneMapped={false} />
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
              <torusGeometry args={[r.radius, 0.011, 10, 220]} />
              <meshMatcapMaterial matcap={matcap} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  )
}

/** Moves the orbit and writes node positions to the DOM every frame. */
function Driver({ nodes, nodeEls, state, running, onReady }: Pick<Props, 'nodes' | 'nodeEls' | 'state' | 'running' | 'onReady'>) {
  const invalidate = useThree((s) => s.invalidate)
  const readyFired = useRef(false)

  useFrame((_, dt) => {
    const s = state.current
    if (!s) return
    const step = Math.min(dt, 0.1)
    let moving = false
    if (s.targetPhase !== null) {
      const d = angleDelta(s.phase, s.targetPhase)
      // With motion paused, a keyboard-focused link jumps into view instead of sweeping round.
      if (Math.abs(d) < 0.2 || !s.autoRotate) {
        s.phase = s.targetPhase
        s.targetPhase = null
      } else {
        s.phase += d * (1 - Math.exp(-step * 7))
        moving = true
      }
    } else if (s.autoRotate && !s.dragging && s.active < 0) {
      s.phase = (s.phase + SPEED * step) % 360
      moving = true
    }
    applyPlacements(nodeEls.current ?? [], placeNodes(nodes, s.phase, s.size), s.size, s.active, s.room)
    if (!readyFired.current) {
      readyFired.current = true
      onReady()
    }
    // Keep rendering only while something is moving.
    if (running && (moving || s.tiltEnabled || s.dragging)) invalidate()
  })

  // Let the DOM controls restart the loop (play, drag, focus, resize).
  useEffect(() => {
    const s = state.current
    if (!s) return
    s.wake = () => {
      if (running) invalidate()
    }
    s.wake()
    return () => {
      s.wake = () => {}
    }
  }, [running, invalidate, state])

  return null
}

function Scene(props: Props & { assets: Assets }) {
  return (
    <>
      <Medallion assets={props.assets} state={props.state} />
      <Rings matcap={props.assets.matcap} />
      <Driver {...props} />
    </>
  )
}

function dispose(a: Assets) {
  a.photo.dispose()
  a.body.dispose()
  a.face.dispose()
  a.matcap.dispose()
}

export default function OrbitScene(props: Props) {
  const { size, running, photoUrl } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null)
  const [assets, setAssets] = useState<Assets | null>(null)
  // Latest callbacks, so the scene isn't re-rendered just because a parent re-rendered.
  const latest = useRef(props)
  latest.current = props
  const onReady = useMemo(() => () => latest.current.onReady(), [])
  const lost = useRef(() => latest.current.onContextLost())

  // Create the renderer once.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onLost = (e: Event) => {
      e.preventDefault()
      lost.current()
    }
    canvas.addEventListener('webglcontextlost', onLost)
    root.current = createRoot(canvas)
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost)
      root.current?.unmount()
      root.current = null
    }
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

  // Configure and render when the size, the running state or the photo changes.
  useEffect(() => {
    const r = root.current
    if (!r || !size || !assets) return
    let cancelled = false
    const { nodes, nodeEls, state } = latest.current
    // Each step checks it is still wanted: the scene may have been removed
    // (WebGL lost, or the page left) while it waited for an idle moment.
    const step = async () => {
      await idle()
      if (cancelled || root.current !== r) return
      await r.configure({
        size: { width: size, height: size, top: 0, left: 0 },
        dpr: [1, 2],
        flat: true, // no tone mapping: the photo keeps its true colours
        frameloop: running ? 'demand' : 'never',
        camera: { position: [0, 0, CAMERA.z], fov: CAMERA.fov, near: 0.1, far: 50 },
        gl: { antialias: true, alpha: true, powerPreference: 'low-power' },
        onCreated: ({ gl }) => gl.setClearColor(0x000000, 0),
      })
      await idle()
      if (cancelled || root.current !== r) return
      r.render(
          <Scene
            nodes={nodes}
            nodeEls={nodeEls}
            state={state}
            photoUrl={photoUrl}
            running={running}
            size={size}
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
  }, [size, running, photoUrl, assets, onReady])

  return <canvas ref={canvasRef} aria-hidden="true" tabIndex={-1} style={{ width: size, height: size, display: 'block', touchAction: 'pan-y' }} />
}
