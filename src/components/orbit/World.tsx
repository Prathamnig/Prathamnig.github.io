import { createRoot, extend, useFrame, useThree, type ReconcilerRoot } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import {
  CanvasTexture,
  Group,
  MathUtils,
  Mesh,
  MeshMatcapMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three'
import { CAMERA, MEDALLION, RINGS } from './orbitMath'
import { angleDelta, applyPlacements, placeNodes, type Frame, type OrbitNode } from './orbitLayout'
import styles from './World.module.css'

// Register only the three.js classes the declarative part uses.
extend({ Group, Mesh, MeshMatcapMaterial, TorusGeometry })

/** Mutable state shared between the DOM controls and the render loop. */
export type OrbitState = {
  phase: number
  targetPhase: number | null
  autoRotate: boolean
  active: number
  dragging: boolean
  pointer: { x: number; y: number }
  tiltEnabled: boolean
  /** The square the orbit is drawn in; the camera centres itself on it. */
  squareEl: HTMLElement | null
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
/** Event horizon radius, in the orbit's units. */
const HORIZON = 2.05
/** Where the dive ends: close enough that the black sphere fills the screen. */
const NEAR_Z = HORIZON * 1.18
/** Where the closing shot pulls back to, behind the contact section. */
const FAR_Z = 30

function cssColor(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Polished chrome matcap for the thin orbital rings. */
function chromeMatcap() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const base = g.createRadialGradient(104, 84, 6, 128, 128, 128)
  base.addColorStop(0, '#fafaf9')
  base.addColorStop(0.25, cssColor('--silver-300', '#d6d3d1'))
  base.addColorStop(0.6, cssColor('--silver-500', '#a6a09b'))
  base.addColorStop(0.88, cssColor('--silver-700', '#5c5650'))
  base.addColorStop(1, '#110f0d')
  g.fillStyle = base
  g.fillRect(0, 0, 256, 256)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  return tex
}

// ---------------------------------------------------------------------------
// Photorealistic Relativistic Raymarched Black Hole (Eventide / Gargantua):
// Traces null geodesics around a Schwarzschild black hole so light from the
// far side of the accretion disk bends naturally over and under the shadow,
// forming the continuous lensed halo, razor-sharp photon ring, turbulent
// Keplerian plasma filaments, and Doppler-beamed black-body spectrum.

const BH_FRAG = /* glsl */ `
  precision highp float;
  uniform vec2 uRes;
  uniform vec2 uCenter;
  uniform float uScale;
  uniform float uTime;
  uniform vec2 uTilt;
  uniform float uFade;
  uniform float uGlitch;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
          mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
          mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 3; i++) {
      v += a * noise3(p);
      p = p * 2.09 + vec3(13.1, 7.7, 5.3);
      a *= 0.48;
    }
    return v;
  }

  // ACES Filmic Tone Mapping for natural, non-cartoonish highlights
  vec3 aces(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  // Black-body plasma spectrum: deep ember -> burnt orange -> gold -> white-hot cream
  vec3 blackBody(float t) {
    vec3 c0 = vec3(0.18, 0.03, 0.01);
    vec3 c1 = vec3(0.85, 0.22, 0.05);
    vec3 c2 = vec3(1.00, 0.52, 0.14);
    vec3 c3 = vec3(1.00, 0.78, 0.34);
    vec3 c4 = vec3(1.00, 0.96, 0.88);
    vec3 col = mix(c0, c1, smoothstep(0.0, 0.28, t));
    col = mix(col, c2, smoothstep(0.28, 0.58, t));
    col = mix(col, c3, smoothstep(0.58, 0.85, t));
    col = mix(col, c4, smoothstep(0.85, 1.25, t));
    return col;
  }

  // Subtle distant starfield in the lensed sky
  vec3 starfield(vec3 rd) {
    vec2 uv = vec2(atan(rd.z, rd.x) * 3.1831, asin(clamp(rd.y, -1.0, 1.0)) * 3.1831);
    vec2 gv = fract(uv * 28.0) - 0.5;
    vec2 id = floor(uv * 28.0);
    float n = hash12(id);
    if (n < 0.955) return vec3(0.0);
    float d = length(gv - (vec2(hash12(id + 1.3), hash12(id + 7.1)) - 0.5) * 0.65);
    float star = smoothstep(0.06, 0.005, d) * ((n - 0.955) / 0.045);
    return vec3(1.0, 0.94, 0.86) * star * 0.45;
  }

  // Evaluate equatorial accretion disk emission at 3D point p
  vec4 sampleDisk(vec3 p, float t) {
    float r = length(p.xz);
    float innerR = 2.15;
    float outerR = 8.4;
    if (r < innerR * 0.94 || r > outerR) return vec4(0.0);

    float rn = (r - innerR) / (outerR - innerR);
    float radial = smoothstep(0.0, 0.055, rn) * pow(clamp(1.0 - rn, 0.0, 1.0), 1.45);

    // Keplerian differential rotation
    float ang = atan(p.z, p.x);
    float omega = 1.75 / pow(max(r * 0.48, 0.35), 1.35);
    float a = ang + t * omega;

    // Seamless polar coordinates for swirling plasma filaments
    vec3 q = vec3(cos(a) * 2.1, sin(a) * 2.1, r * 3.0);
    float n = fbm(q);
    float rings = 0.52 + 0.48 * sin(r * 21.0 + n * 5.8);
    float fine = noise3(vec3(cos(a) * 6.0, sin(a) * 6.0, r * 12.0));
    float density = radial * (0.42 + 0.58 * n) * (0.62 + 0.38 * rings) * (0.72 + 0.38 * fine);

    // Relativistic Doppler beaming: left approaching side (-x) is brighter & hotter
    float doppler = pow(clamp(1.0 + 0.56 * (-p.x / max(r, 0.001)), 0.30, 1.72), 1.8);
    float intensity = density * doppler * 1.68;

    float heat = clamp(intensity * 0.75 + (1.0 - rn) * 0.36, 0.0, 1.35);
    return vec4(blackBody(heat) * intensity, clamp(density * 0.88, 0.0, 1.0));
  }

  void main() {
    vec2 px = vUv * uRes;
    // Optional glitch offset during horizon crossing
    if (uGlitch > 0.001) {
      float tick = floor(uTime * 15.0);
      float band = floor(vUv.y * 32.0);
      float n = hash12(vec2(band, tick));
      px.x += (n - 0.5) * uRes.x * 0.08 * uGlitch * step(0.58, n);
    }

    vec2 uv = (px - uCenter) / max(uScale, 1.0);
    // Slight roll so the disk matches Eventide's cinematic tilt
    float roll = -0.055;
    float cr = cos(roll), sr = sin(roll);
    uv = mat2(cr, -sr, sr, cr) * uv;

    // Camera positioned at distance 11.5 looking at origin, elevated ~9 deg above disk
    float camDist = 11.5;
    float elev = 0.16 + uTilt.y * 0.05;
    float yaw = uTilt.x * 0.06;

    vec3 ro = vec3(
      sin(yaw) * camDist,
      sin(elev) * camDist,
      cos(yaw) * cos(elev) * camDist
    );
    vec3 forward = normalize(-ro);
    vec3 right = normalize(cross(forward, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, forward);

    // Field of view tuned so shadow radius ~ 1.0 in uv space
    vec3 rd = normalize(forward * 3.1 + right * uv.x + up * uv.y);

    // Geodesic raymarching (44 adaptive steps + exact disk plane crossing for silky 60fps)
    vec3 p = ro;
    vec3 vel = rd;
    vec3 accum = vec3(0.0);
    float transmittance = 1.0;
    bool hitHorizon = false;
    float minR = 100.0;

    for (int i = 0; i < 44; i++) {
      float r = length(p);
      minR = min(minR, r);

      if (r < 1.15) {
        hitHorizon = true;
        break;
      }
      if (r > 18.0 && dot(p, vel) > 0.0) {
        break;
      }

      float stepSize = clamp(r * 0.14, 0.08, 0.55);

      // Schwarzschild-like gravitational bending: -1.65 * h^2 * p / r^5
      vec3 h = cross(p, vel);
      float h2 = dot(h, h);
      vec3 accel = -1.65 * h2 * p / pow(r, 5.0);
      vel = normalize(vel + accel * stepSize);

      vec3 nextP = p + vel * stepSize;

      // Exact equatorial disk plane crossing (y = 0) -> zero banding, crisp detail
      if (p.y * nextP.y <= 0.0) {
        float frac = abs(p.y) / max(abs(p.y) + abs(nextP.y), 1e-5);
        vec3 hitP = mix(p, nextP, frac);
        if (length(hitP.xz) < 7.6) {
          vec4 d = sampleDisk(hitP, uTime);
          accum += d.rgb * 0.92 * transmittance;
          transmittance *= (1.0 - d.a * 0.72);
        }
      }

      p = nextP;
    }

    // Razor-sharp photon ring glow for grazing rays near the critical impact parameter
    float photonGlow = exp(-pow((minR - 1.46) / 0.13, 2.0)) * 0.88;
    float haloGlow = exp(-pow((minR - 1.95) / 0.9, 2.0)) * 0.16;
    if (!hitHorizon) {
      accum += starfield(vel) * transmittance;
      accum += blackBody(0.98) * photonGlow * transmittance;
      accum += blackBody(0.45) * haloGlow * transmittance;
    } else {
      // Subtle inner edge photon rim
      accum += blackBody(1.08) * photonGlow * 0.42 * transmittance;
    }

    // Tone-map & blend seamlessly into Eventide's #110f0d warm obsidian void
    vec3 mapped = aces(accum * 1.15);
    vec3 voidBg = vec3(0.0471, 0.0392, 0.0353); // #0c0a09
    vec3 col = mix(voidBg, mapped + voidBg * 0.35, clamp(length(mapped) * 1.35, 0.0, 1.0));

    // Soft outer radial vignette so disk edges melt smoothly into the page
    float vig = smoothstep(1.35, 0.25, length(vUv - 0.5) * 1.45);
    col = mix(voidBg, col, mix(0.65, 1.0, vig));
    col = mix(voidBg, col, uFade);

    gl_FragColor = vec4(col, 1.0);
  }
`

function makeBlackHole() {
  const material = new ShaderMaterial({
    uniforms: {
      uRes: { value: new Vector2(1, 1) },
      uCenter: { value: new Vector2(0, 0) },
      uScale: { value: 120 },
      uTime: { value: 0 },
      uTilt: { value: new Vector2(0, 0) },
      uFade: { value: 1 },
      uGlitch: { value: 0 },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: BH_FRAG,
    depthTest: false,
    depthWrite: false,
  })
  const scene = new Scene()
  scene.add(new Mesh(new PlaneGeometry(2, 2), material))
  return { scene, camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1), material }
}

// ---------------------------------------------------------------------------

/** Pixel focal length for a stage of `size` px. */
const focal = (size: number) => size / 2 / Math.tan(HALF_FOV)

/** Opacity of the orbital rings: they fade as the dive begins. */
type Fade = { value: number }

function Rings({ matcap, fade }: { matcap: CanvasTexture; fade: Fade }) {
  const mats = useRef<(MeshMatcapMaterial | null)[]>([])
  const group = useRef<Group>(null)
  useFrame(() => {
    if (group.current) group.current.visible = fade.value > 0.005
    for (const m of mats.current) if (m) m.opacity = fade.value * 0.42
  })
  return (
    <group ref={group}>
      {RINGS.map((r, i) => (
        <group key={i} rotation={[0, 0, MathUtils.degToRad(r.roll)]}>
          <group rotation={[MathUtils.degToRad(r.tilt), 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r.radius, 0.009, 10, 220]} />
              <meshMatcapMaterial
                ref={(m: MeshMatcapMaterial | null) => {
                  mats.current[i] = m
                }}
                matcap={matcap}
                transparent
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}

/** Reads the page: how far into the hero's dive, and how far the contact
 * section has come into view (for the closing pull-back). */
function readScroll() {
  const vh = window.innerHeight
  const hero = document.getElementById('hero')
  const contact = document.getElementById('contact')
  let dive = 0
  if (hero) {
    const r = hero.getBoundingClientRect()
    const pin = r.height - vh
    dive = pin > 4 ? clamp01(-r.top / pin) : clamp01(-r.top / vh) * 0.6
  }
  let back = 0
  if (contact) {
    const r = contact.getBoundingClientRect()
    back = clamp01((vh - r.top) / (vh * 0.85))
  }
  return { dive, back, heroOnScreen: hero ? hero.getBoundingClientRect().bottom > 0 : false }
}

/** Camera, render passes, orbit links and the readout, every frame. */
function Rig({ nodes, nodeEls, nodeLayer, state, running, reduced, onReady, fade }: Omit<Props, 'photoUrl' | 'onContextLost'> & { fade: Fade }) {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const scene = useThree((s) => s.scene)
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const readyFired = useRef(false)
  const smoothZ = useRef<number | null>(null)
  const smoothX = useRef(0)
  const clock = useRef(0)
  const v = useMemo(() => new Vector3(), [])
  const hole = useMemo(() => makeBlackHole(), [])

  useEffect(
    () => () => {
      hole.scene.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose()
          ;(o.material as ShaderMaterial).dispose()
        }
      })
    },
    [hole],
  )

  // Priority 1: this frame callback does all the drawing itself.
  useFrame((_, dt) => {
    const s = state.current
    if (!s || !size.width) return
    const step = Math.min(dt, 0.1)
    const W = size.width
    const H = size.height
    const sq = s.squareEl?.getBoundingClientRect()
    const S = sq && sq.width ? sq.width : Math.min(W, H)
    const f = focal(S)
    const { dive, back, heroOnScreen } = readScroll()
    const motion = !reduced && s.autoRotate

    // Where the camera wants to be: diving in through the hero, waiting in the
    // dark, then pulling far back for the closing shot.
    const dz = smooth(dive)
    let wantZ = CAMERA.z + (NEAR_Z - CAMERA.z) * dz
    let wantX = 0
    if (back > 0) {
      const b = 1 - Math.pow(1 - back, 3)
      wantZ = NEAR_Z + (FAR_Z - NEAR_Z) * b
      wantX = W >= 900 ? -W * 0.24 * b : 0
    }
    if (smoothZ.current === null || reduced) {
      smoothZ.current = wantZ
      smoothX.current = wantX
    } else {
      const k = 1 - Math.exp(-step * 9)
      smoothZ.current += (wantZ - smoothZ.current) * k
      smoothX.current += (wantX - smoothX.current) * k
    }
    const camZ = smoothZ.current
    const settling = Math.abs(wantZ - camZ) > 0.002 || Math.abs(wantX - smoothX.current) > 0.5

    // Lens: the orbit keeps the size it has in its square, centred on the square.
    const cx = sq ? sq.left + sq.width / 2 : W / 2
    const cy = sq ? sq.top + sq.height / 2 : H / 2
    const inHero = back === 0
    const pcx = inHero ? cx : W / 2 - smoothX.current
    const pcy = inHero ? Math.min(Math.max(cy, H * 0.2), H * 0.8) : H / 2
    camera.fov = MathUtils.radToDeg(2 * Math.atan(H / 2 / f))
    camera.aspect = W / H
    camera.setViewOffset(W, H, W / 2 - pcx, H / 2 - pcy, W, H)
    camera.position.set(0, 0, camZ)
    camera.updateProjectionMatrix()

    // Rings and links fade out over the first part of the dive.
    fade.value = inHero ? 1 - smooth(clamp01(dive / 0.32)) : 0

    // The orbit turns while the hero is on screen and motion is on.
    let spinning = false
    if (s.targetPhase !== null) {
      const d = angleDelta(s.phase, s.targetPhase)
      if (Math.abs(d) < 0.2 || !s.autoRotate) {
        s.phase = s.targetPhase
        s.targetPhase = null
      } else {
        s.phase += d * (1 - Math.exp(-step * 7))
        spinning = true
      }
    } else if (s.autoRotate && !s.dragging && s.active < 0 && fade.value > 0.5) {
      s.phase = (s.phase + SPEED * step) % 360
      spinning = true
    }

    // Project the links with the real camera.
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
    const layer = nodeLayer.current
    if (layer) {
      layer.style.opacity = fade.value.toFixed(3)
      layer.dataset.faded = fade.value < 0.5 ? 'true' : 'false'
    }

    // The readout on the hero: distance to the horizon, in horizon radii.
    const readout = document.getElementById('horizon-readout')
    if (readout && inHero) readout.textContent = (camZ / HORIZON).toFixed(2)
    document.getElementById('hero')?.style.setProperty('--dive', dive.toFixed(3))

    // --- Draw ---
    if (motion) clock.current += step
    const t = clock.current
    const dark = inHero && dive >= 0.999
    const pr = gl.getPixelRatio()
    const bw = Math.round(W * pr)
    const bh = Math.round(H * pr)

    gl.autoClear = false
    gl.setClearColor(0x0c0a09, 1)
    if (!dark) {
      const holeR = (HORIZON * (H / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2)))) / Math.max(camZ, 0.01)
      const u = hole.material.uniforms
      u.uRes.value.set(bw, bh)
      u.uCenter.value.set(centre.x * pr, (H - centre.y) * pr)
      u.uScale.value = holeR * pr * 0.78
      u.uTime.value = t
      u.uTilt.value.set(s.tiltEnabled ? s.pointer.x : 0, s.tiltEnabled ? s.pointer.y : 0)
      const crossing = inHero ? clamp01((dive - 0.8) / 0.18) : 0
      u.uGlitch.value = reduced ? 0 : Math.sin(Math.PI * crossing) * 0.85
      u.uFade.value = inHero ? 1 - smooth(clamp01((dive - 0.86) / 0.14)) : 0.35 + 0.65 * smooth(back)
      gl.clear()
      gl.render(hole.scene, hole.camera)
    } else {
      gl.clear()
    }

    // Subtle orbital rings on top of the black hole.
    if (fade.value > 0.005) {
      gl.clearDepth()
      gl.render(scene, camera)
    }

    if (!readyFired.current) {
      readyFired.current = true
      onReady()
    }
    const visibleMotion = motion && !dark && (heroOnScreen || back > 0)
    const glitching = !reduced && inHero && dive > 0.78 && dive < 0.99
    if (running && (settling || spinning || visibleMotion || glitching || s.dragging || (s.tiltEnabled && fade.value > 0.5))) invalidate()
  }, 1)

  useEffect(() => {
    const s = state.current
    if (!s) return
    s.wake = () => {
      if (running) invalidate()
    }
    const onScroll = () => s.wake()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    s.wake()
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      s.wake = () => {}
    }
  }, [running, invalidate, state])

  return null
}

function SceneRoot(props: Props & { matcap: CanvasTexture }) {
  const fade = useMemo<Fade>(() => ({ value: 1 }), [])
  return (
    <>
      <Rings matcap={props.matcap} fade={fade} />
      <Rig {...props} fade={fade} />
    </>
  )
}

export default function World(props: Props) {
  const { running, reduced } = props
  const layerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null)
  const matcap = useMemo(() => chromeMatcap(), [])
  const [view, setView] = useState({ width: 0, height: 0 })
  const latest = useRef(props)
  latest.current = props
  const onReady = useMemo(() => () => latest.current.onReady(), [])
  const lost = useRef(() => latest.current.onContextLost())

  useEffect(() => () => matcap.dispose(), [matcap])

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

  useEffect(
    () => () => {
      root.current?.unmount()
      root.current = null
    },
    [],
  )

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

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !view.width) return
    if (!root.current) root.current = createRoot(canvas)
    const r = root.current
    let cancelled = false
    const { nodes, nodeEls, nodeLayer, state, photoUrl } = latest.current
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const step = async () => {
      if (cancelled || root.current !== r) return
      await r.configure({
        size: { width: view.width, height: view.height, top: 0, left: 0 },
        dpr: [1, Math.min(window.devicePixelRatio || 1, coarse ? 1.0 : 1.25)],
        flat: true,
        frameloop: running ? 'demand' : 'never',
        camera: { position: [0, 0, CAMERA.z], fov: CAMERA.fov, near: 0.05, far: 200 },
        gl: { antialias: true, alpha: false, powerPreference: 'high-performance' },
        onCreated: ({ gl }) => gl.setClearColor(0x0c0a09, 1),
      })
      if (cancelled || root.current !== r) return
      r.render(
        <SceneRoot
          nodes={nodes}
          nodeEls={nodeEls}
          nodeLayer={nodeLayer}
          state={state}
          photoUrl={photoUrl}
          running={running}
          reduced={reduced}
          onReady={onReady}
          onContextLost={lost.current}
          matcap={matcap}
        />,
      )
    }
    step().catch(() => {
      if (!cancelled) latest.current.onContextLost()
    })
    return () => {
      cancelled = true
    }
  }, [view, running, reduced, matcap, onReady])

  return createPortal(
    <div ref={layerRef} className={styles.layer} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.canvas} tabIndex={-1} />
    </div>,
    document.body,
  )
}
