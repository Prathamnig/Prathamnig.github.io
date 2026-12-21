import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createStage, cssColor } from './stage'

/* ------------------------------------------------------------------------
   The hero: a small planet built from parts.

   About a thousand bevelled blocks (glazed porcelain, with a few in mirror
   chrome) tile a sphere around a black core, some standing proud like
   buildings. A belt of loose parts orbits it on a tilted plane, and a still
   star field sits far behind.

   - On load the parts fly in and assemble, pole to pole.
   - The planet leans toward the pointer and can be spun by dragging.
   - Scrolling takes it apart: parts drift outward along their normals,
     tumbling, and the camera moves in.

   Lighting is a hand-made studio, not a preset: one big softbox on the left,
   a thin rim strip behind on the right, black everywhere else. That gives
   the hard terminator of a moon at quarter phase.

   Cost: one draw call per material (instancing), every per-part movement
   happens in the vertex shader, and the loop stops when nothing moves or
   the hero is off screen.
   ------------------------------------------------------------------------ */

export type Report = (progress: number, step: string) => void

export type Planet = {
  /** Pointer position, -1 to 1 on both axes. */
  setPointer: (x: number, y: number) => void
  /** How far the hero has been scrolled through, 0 to 1. */
  setScroll: (p: number) => void
  setPaused: (paused: boolean) => void
  setActive: (active: boolean) => void
  /** Resolves once the first frame is on screen. */
  ready: Promise<void>
  dispose: () => void
}

type Options = {
  /** Fewer parts and a lower pixel ratio, for phones and slow machines. */
  lite: boolean
  /** No assembly flight, no idle spin, no scroll break-apart. */
  reduced: boolean
  paused: boolean
  report?: Report
  onContextLost?: () => void
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const nextFrame = () => new Promise<void>((r) => setTimeout(r, 0))

/** A seeded random so the planet is the same shape for every visitor. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene()
  room.background = new THREE.Color(0x000000)
  const panel = (w: number, h: number, x: number, y: number, z: number, intensity: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(intensity), side: THREE.DoubleSide }),
    )
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  panel(6, 9, -11, 1.5, 0.5, 6) // key softbox, hard from the left
  panel(1, 12, 7, 2, -9, 1.9) // rim strip, behind on the right
  panel(10, 0.8, -2, 11, 1, 0.55) // top strip, catches the bevels
  panel(14, 5, 0, -10, 3, 0.05) // the faintest floor bounce
  const pmrem = new THREE.PMREMGenerator(renderer)
  const tex = pmrem.fromScene(room, 0.02).texture
  room.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    ;(m.material as THREE.Material | undefined)?.dispose()
  })
  pmrem.dispose()
  return tex
}

type Shared = { assemble: { value: number }; explode: { value: number } }

/** Moves each instance in the vertex shader: flies it in during assembly and
 * pushes it out (tumbling) as the page scrolls. */
function scatter<T extends THREE.Material>(mat: T, u: Shared): T {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uAssemble = u.assemble
    sh.uniforms.uExplode = u.explode
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aDir;
        attribute vec2 aSeed;
        uniform float uAssemble;
        uniform float uExplode;
        mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        float sA = clamp((uAssemble - aSeed.x) / 0.5, 0.0, 1.0);
        sA = 1.0 - pow(1.0 - sA, 4.0);
        float sE = uExplode * uExplode * (0.35 + aSeed.y * 1.3);
        float sTwist = (1.0 - sA) * (aSeed.y - 0.5) * 7.0 + sE * (aSeed.y - 0.5) * 2.6;
        objectNormal.xy = rot2(sTwist) * objectNormal.xy;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.xy = rot2(sTwist) * transformed.xy;
        transformed *= mix(0.1, 1.0, sA);`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition.xyz += aDir * ((1.0 - sA) * (4.0 + aSeed.y * 7.0) + sE * 1.7);
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`,
      )
  }
  mat.customProgramCacheKey = () => 'scatter-v1'
  return mat
}

function starSprite(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 32
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 32, 32)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Small critically damped spring. */
class S {
  v = 0
  x: number
  t: number
  k: number
  constructor(x = 0, k = 60) {
    this.x = x
    this.t = x
    this.k = k
  }
  step(dt: number) {
    const d = 2 * Math.sqrt(this.k)
    this.v += (-this.k * (this.x - this.t) - d * this.v) * dt
    this.x += this.v * dt
    return this.x
  }
  get moving() {
    return Math.abs(this.x - this.t) > 1e-4 || Math.abs(this.v) > 1e-4
  }
}

export async function createPlanet(canvas: HTMLCanvasElement, opts: Options): Promise<Planet> {
  const report = opts.report ?? (() => {})
  report(0.12, 'Setting up the studio')
  await nextFrame()

  const stage = createStage(canvas, { fov: 30, exposure: 1.05, maxDpr: opts.lite ? 1.5 : 1.75, onContextLost: opts.onContextLost })
  const { scene, camera, renderer } = stage
  stage.setPaused(opts.paused || opts.reduced)
  scene.environment = studioEnvironment(renderer)
  scene.environmentIntensity = 0.55

  // Light from the side: the planet sits at quarter phase, lit half and
  // dark half, with a rim of light catching the far edge.
  const key = new THREE.DirectionalLight(0xffffff, 3.6)
  key.position.set(-9, 3, -0.6)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xffffff, 1.3)
  rim.position.set(6, 1.5, -7)
  scene.add(rim)

  report(0.3, 'Placing parts')
  await nextFrame()

  const u: Shared = { assemble: { value: opts.reduced ? 1.2 : 0 }, explode: { value: 0 } }
  const rand = rng(4324425026)
  const R = 2
  const N = opts.lite ? 950 : 1750
  const base = Math.sqrt((4 * Math.PI * R * R) / N)

  const porcelain = scatter(
    // Standard (not physical) materials: a clearcoat layer on 2,500 parts
    // cost a third of the frame on integrated graphics for little gain.
    new THREE.MeshStandardMaterial({
      color: cssColor('--scene-porcelain', '#d9dbd9'),
      roughness: 0.32,
      metalness: 0,
    }),
    u,
  )
  const chrome = scatter(
    new THREE.MeshStandardMaterial({ color: cssColor('--scene-chrome', '#e9ebec'), metalness: 1, roughness: 0.14 }),
    u,
  )

  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.14)
  const isChrome: boolean[] = []
  for (let i = 0; i < N; i++) isChrome.push(rand() < 0.06)
  const counts = { chrome: isChrome.filter(Boolean).length, porcelain: 0 }
  counts.porcelain = N - counts.chrome

  const makeMesh = (material: THREE.Material, count: number) => {
    const g = geo.clone()
    g.setAttribute('aDir', new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2))
    const mesh = new THREE.InstancedMesh(g, material, count)
    mesh.frustumCulled = false
    return mesh
  }
  const pMesh = makeMesh(porcelain, counts.porcelain)
  const cMesh = makeMesh(chrome, counts.chrome)

  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const twist = new THREE.Quaternion()
  const Z = new THREE.Vector3(0, 0, 1)
  const n = new THREE.Vector3()
  const p = new THREE.Vector3()
  const sc = new THREE.Vector3()
  const idx = { p: 0, c: 0 }

  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 2
    const r = Math.sqrt(1 - y * y)
    const th = i * GOLDEN
    n.set(Math.cos(th) * r, y, Math.sin(th) * r)
    const s = base * (0.82 + rand() * 0.2)
    let h = base * (0.5 + rand() ** 2 * 0.95)
    if (rand() < 0.016) h *= 2.2
    p.copy(n).multiplyScalar(R + h * 0.5 - base * 0.3)
    q.setFromUnitVectors(Z, n)
    twist.setFromAxisAngle(Z, rand() * Math.PI)
    q.multiply(twist)
    sc.set(s, s, h)
    m.compose(p, q, sc)
    const target = isChrome[i] ? cMesh : pMesh
    const j = isChrome[i] ? idx.c++ : idx.p++
    target.setMatrixAt(j, m)
    const dir = target.geometry.getAttribute('aDir') as THREE.InstancedBufferAttribute
    const seed = target.geometry.getAttribute('aSeed') as THREE.InstancedBufferAttribute
    dir.setXYZ(j, n.x, n.y, n.z)
    // Assembly sweeps from the north pole down, with a little scatter.
    seed.setXY(j, ((1 - y) / 2) * 0.6 + rand() * 0.14, rand())
  }

  const planet = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.985, 64, 32),
    new THREE.MeshStandardMaterial({ color: cssColor('--scene-core', '#050506'), roughness: 0.75 }),
  )
  planet.add(core, pMesh, cMesh)

  // The belt: loose parts on a tilted ring.
  const beltCount = opts.lite ? 360 : 760
  const belt = makeMesh(porcelain, beltCount)
  const beltChrome = makeMesh(chrome, Math.round(beltCount * 0.2))
  const putBelt = (mesh: THREE.InstancedMesh, count: number) => {
    const dir = mesh.geometry.getAttribute('aDir') as THREE.InstancedBufferAttribute
    const seed = mesh.geometry.getAttribute('aSeed') as THREE.InstancedBufferAttribute
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      // Denser toward the inner edge, like a real ring.
      // Two bands with a gap between them, like a real ring system.
      const rr = rand() < 0.72 ? 2.85 + rand() ** 1.3 * 0.5 : 3.5 + rand() * 0.28
      p.set(Math.cos(a) * rr, (rand() - 0.5) * 0.025, Math.sin(a) * rr)
      q.setFromEuler(new THREE.Euler(rand() * 6.3, rand() * 6.3, rand() * 6.3))
      const s = 0.016 + rand() ** 3 * 0.075
      sc.set(s, s * (0.6 + rand() * 0.8), s * (0.6 + rand() * 0.9))
      m.compose(p, q, sc)
      mesh.setMatrixAt(i, m)
      dir.setXYZ(i, Math.cos(a), 0, Math.sin(a))
      seed.setXY(i, 0.35 + rand() * 0.5, rand())
    }
  }
  putBelt(belt, beltCount)
  putBelt(beltChrome, Math.round(beltCount * 0.2))
  const beltSpin = new THREE.Group()
  beltSpin.add(belt, beltChrome)
  const beltTilt = new THREE.Group()
  beltTilt.rotation.set(1.16, 0, -0.32)
  beltTilt.add(beltSpin)

  const world = new THREE.Group()
  world.rotation.z = 0.16
  world.add(planet, beltTilt)
  scene.add(world)

  // Stars: fixed, far away, a slight parallax against the planet.
  const starCount = opts.lite ? 900 : 1800
  const pos = new Float32Array(starCount * 3)
  const col = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const v = new THREE.Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize()
    if (v.z > 0.55) v.z -= 1.1 // keep most stars behind the planet
    v.normalize().multiplyScalar(70 + rand() * 90)
    pos.set([v.x, v.y, v.z], i * 3)
    const b = 0.18 + rand() ** 4 * 0.9
    col.set([b, b, b * 0.98], i * 3)
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 2.2,
      sizeAttenuation: false,
      map: starSprite(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(stars)

  // Layout: on wide screens the planet sits right of centre, partly off the
  // edge; on tall screens it is centred in the top half.
  let baseZ = 12
  stage.onResize((w, h) => {
    const aspect = w / h
    if (w >= 900) {
      baseZ = 13.5
      camera.setViewOffset(w, h, -0.21 * w, 0.06 * h, w, h)
    } else {
      const halfW = 2.55
      baseZ = Math.min(26, Math.max(12, halfW / (Math.tan(THREE.MathUtils.degToRad(15)) * aspect)))
      camera.setViewOffset(w, h, 0, (0.5 - (aspect < 0.8 ? 0.33 : 0.42)) * h, w, h)
    }
  })

  report(0.6, 'Compiling shaders')
  await nextFrame()

  // Interaction state.
  const tiltX = new S(0, 40)
  const tiltY = new S(0, 40)
  const explode = new S(0, 90)
  let spin = 0
  let spinV = 0
  let paused = opts.paused || opts.reduced
  let assembleT = opts.reduced ? 99 : 0
  let dragging = false
  let lastX = 0

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    dragging = true
    lastX = e.clientX
    canvas.setPointerCapture(e.pointerId)
    canvas.dataset.dragging = 'true'
    stage.invalidate()
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    const dx = e.clientX - lastX
    lastX = e.clientX
    spinV = (dx / Math.max(320, stage.size.w)) * 9 * 60
    spin += (dx / Math.max(320, stage.size.w)) * 9
    stage.invalidate()
  }
  const onUp = () => {
    dragging = false
    delete canvas.dataset.dragging
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)

  stage.onFrame((dt, time) => {
    // Assembly runs on real time even when idle motion is paused: it is the
    // page arriving, not decoration. Reduced motion skips it entirely.
    if (assembleT < 3) {
      assembleT += dt
      u.assemble.value = Math.min(1.25, assembleT / 1.9)
    }
    if (!dragging) {
      spin += spinV * dt
      spinV *= Math.exp(-dt * 2.2)
    }
    const idle = paused ? 0 : time * 0.07
    tiltX.step(dt)
    tiltY.step(dt)
    explode.step(dt)
    planet.rotation.set(tiltX.x, idle + spin + tiltY.x, 0)
    beltSpin.rotation.y = idle * 0.6 + spin * 0.5
    beltTilt.rotation.x = 1.16 + tiltX.x * 0.6
    u.explode.value = explode.x
    core.scale.setScalar(Math.max(0.05, 1 - explode.x * 0.55) * (0.55 + 0.45 * Math.min(1, u.assemble.value)))
    camera.position.z = baseZ - explode.x * 1.4
    stars.rotation.set(tiltX.x * -0.08, tiltY.x * -0.12, 0)
    return assembleT < 3 || dragging || Math.abs(spinV) > 0.002 || tiltX.moving || tiltY.moving || explode.moving
  })

  report(0.85, 'Compiling shaders')
  await stage.ready
  report(1, 'Ready')

  return {
    ready: stage.ready,
    setPointer(x, y) {
      if (opts.reduced) return
      tiltX.t = y * 0.18
      tiltY.t = x * 0.32
      stage.invalidate()
    },
    setScroll(v) {
      if (opts.reduced) return
      explode.t = v
      stage.invalidate()
    },
    setPaused(pz) {
      paused = pz || opts.reduced
      stage.setPaused(paused)
    },
    setActive(a) {
      stage.setActive(a)
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      geo.dispose()
      stage.dispose()
    },
  }
}
