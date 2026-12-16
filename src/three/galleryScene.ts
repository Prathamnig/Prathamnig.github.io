import * as THREE from 'three'
import { mod } from '../lib/spring'
import { createStage, cssVar } from './stage'
import { softwareGL } from './webgl'

/* ------------------------------------------------------------------------
   Infinite gallery (WebGL).

   A block of COLS x ROWS tiles repeats 3 x 3 around the camera, so dragging
   never reaches an edge. A vertex shader bends the wall like a lens (edges
   fall away), shears it with drag speed, and a fragment shader rounds the
   corners, slides a soft light across each tile and fades the far edges
   into fog. Picking uses the same bend in JS, so clicks land on what you see.
   ------------------------------------------------------------------------ */

export type TileSpec = {
  id: string
  /** Draws the tile's face into a 2D canvas of the given size. */
  draw: (g: CanvasRenderingContext2D, w: number, h: number, img?: HTMLImageElement) => void
  image?: string
}

export const COLS = 6
export const ROWS = 4
const TW = 3.2
const TH = 2.2
const GAP = 0.34
const CW = TW + GAP
const CH = TH + GAP
const BW = COLS * CW
const BH = ROWS * CH
const BEND = 0.016

const vertex = /* glsl */ `
  uniform vec2 uVel;
  uniform float uBend;
  uniform float uHover;
  varying vec2 vUv;
  varying float vFade;
  void main() {
    vUv = uv;
    vec3 p = position * (1.0 + uHover * 0.06);
    vec4 world = modelMatrix * vec4(p, 1.0);
    float r2 = world.x * world.x + world.y * world.y;
    world.z -= r2 * uBend;
    world.x += uVel.x * world.y * 0.012;
    world.y += uVel.y * world.x * 0.012;
    vFade = smoothstep(9.0, 15.5, sqrt(r2));
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uFog;
  uniform float uHover;
  uniform float uShine;
  uniform float uAspect;
  varying vec2 vUv;
  varying float vFade;
  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float d = roundedBox(p, vec2(uAspect * 0.5, 0.5), 0.07);
    if (d > 0.0) discard;
    vec4 tex = texture2D(uMap, vUv);
    vec3 col = tex.rgb;
    // A soft diagonal light that slides as the wall moves.
    float band = vUv.x * 0.8 + vUv.y * 0.6 + uShine;
    float sheen = smoothstep(0.42, 0.5, fract(band)) * (1.0 - smoothstep(0.5, 0.62, fract(band)));
    col += sheen * (0.035 + uHover * 0.06);
    // A lit rim like a polished edge.
    float rim = smoothstep(-0.012, 0.0, d);
    col = mix(col, vec3(1.0), rim * 0.4);
    col *= 1.0 + uHover * 0.04;
    col = mix(col, uFog, vFade);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

export type GalleryApi = {
  /** Glide so tile i sits in the middle of the screen. */
  focusTile: (i: number) => void
  nudge: (dx: number, dy: number) => void
  setPaused: (paused: boolean, reduced: boolean) => void
  dispose: () => void
}

export function mountGalleryScene(
  canvas: HTMLCanvasElement,
  tiles: TileSpec[],
  cb: { onOpen: (i: number) => void; onHover: (i: number | null) => void; onMove: () => void; onContextLost: () => void },
): GalleryApi {
  const stage = createStage(canvas, { fov: 38, fog: null, onContextLost: cb.onContextLost })
  const { camera, scene, renderer } = stage
  camera.position.set(0, 0, 14)
  const fog = new THREE.Color(cssVar('--scene-fog', '#abb3b7'))

  const geo = new THREE.PlaneGeometry(TW, TH, 24, 16)
  const texW = 1024
  const texH = Math.round((texW * TH) / TW)
  const mats = tiles.map((tile) => {
    const c = document.createElement('canvas')
    c.width = texW
    c.height = texH
    const g = c.getContext('2d')!
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const paint = (img?: HTMLImageElement) => {
      tile.draw(g, texW, texH, img)
      tex.needsUpdate = true
      stage.invalidate(2)
    }
    paint()
    if (tile.image) {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => paint(img)
      img.src = tile.image
    }
    return new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uMap: { value: tex },
        uVel: { value: new THREE.Vector2() },
        uBend: { value: BEND },
        uHover: { value: 0 },
        uShine: { value: 0 },
        uFog: { value: fog },
        uAspect: { value: TW / TH },
      },
    })
  })

  // 3 x 3 copies of the block, sharing materials.
  type Inst = { mesh: THREE.Mesh; tile: number; bx: number; by: number }
  const insts: Inst[] = []
  for (let cy = 0; cy < 3; cy++)
    for (let cx = 0; cx < 3; cx++)
      tiles.forEach((_, i) => {
        const col = i % COLS
        const row = Math.floor(i / COLS)
        // Odd columns sit half a row lower: a staggered wall, not a spreadsheet.
        const bx = col * CW + cx * BW
        const by = -(row * CH + (col % 2) * CH * 0.5) - cy * BH
        const mesh = new THREE.Mesh(geo, mats[i])
        scene.add(mesh)
        insts.push({ mesh, tile: i, bx, by })
      })

  // Motion state
  const off = { x: -BW / 2 + CW / 2, y: BH / 2 - CH / 2 }
  const vel = { x: 0, y: 0 }
  const shear = new THREE.Vector2()
  let glide: { x: number; y: number } | null = null
  let dragging = false
  let lastInput = performance.now()
  let paused = false
  let reduced = false
  let hovered: number | null = null
  const hover = tiles.map(() => 0)
  let shine = 0

  const place = () => {
    for (const it of insts) {
      const x = mod(it.bx + off.x + 1.5 * BW, 3 * BW) - 1.5 * BW
      const y = mod(it.by + off.y + 1.5 * BH, 3 * BH) - 1.5 * BH
      it.mesh.position.set(x, y, 0)
    }
  }

  stage.onResize((w, h) => {
    camera.position.z = w / h < 0.8 ? 23 : 14
  })

  stage.onFrame((dt) => {
    let moving = false
    if (glide) {
      const k = reduced ? 1 : 1 - Math.exp(-dt * 8)
      off.x += (glide.x - off.x) * k
      off.y += (glide.y - off.y) * k
      vel.x = vel.y = 0
      if (Math.abs(glide.x - off.x) < 0.002 && Math.abs(glide.y - off.y) < 0.002) glide = null
      moving = true
    } else if (!dragging) {
      const f = Math.exp(-dt * 3.4)
      vel.x *= f
      vel.y *= f
      if (!paused && !reduced && !softwareGL() && performance.now() - lastInput > 2200) {
        const k = 1 - Math.exp(-dt * 0.7)
        vel.x += (-0.32 - vel.x) * k
        vel.y += (0.18 - vel.y) * k
      }
      off.x += vel.x * dt
      off.y += vel.y * dt
      if (Math.abs(vel.x) + Math.abs(vel.y) > 0.01) moving = true
    }
    // Shear follows speed with a little lag, then relaxes.
    const tx = reduced ? 0 : THREE.MathUtils.clamp(vel.x, -18, 18)
    const ty = reduced ? 0 : THREE.MathUtils.clamp(vel.y, -18, 18)
    shear.x += (tx - shear.x) * Math.min(1, dt * 6)
    shear.y += (ty - shear.y) * Math.min(1, dt * 6)
    if (shear.lengthSq() > 0.0004) moving = true
    shine += (vel.x - vel.y) * dt * 0.025
    mats.forEach((m, i) => {
      const t = i === hovered ? 1 : 0
      hover[i] += (t - hover[i]) * Math.min(1, dt * (reduced ? 60 : 10))
      if (Math.abs(hover[i] - t) > 0.002) moving = true
      m.uniforms.uHover.value = hover[i]
      m.uniforms.uVel.value.copy(shear)
      m.uniforms.uShine.value = shine
    })
    place()
    return moving || dragging
  })
  place()

  // Picking with the same bend the shader applies.
  const v = new THREE.Vector3()
  const bentScreen = (x: number, y: number) => {
    v.set(x, y, -(x * x + y * y) * BEND).project(camera)
    return { x: (v.x * 0.5 + 0.5) * stage.size.w, y: (-v.y * 0.5 + 0.5) * stage.size.h }
  }
  const pick = (sx: number, sy: number): number | null => {
    let best: number | null = null
    let bestZ = Infinity
    for (const it of insts) {
      const p = it.mesh.position
      if (Math.abs(p.x) > 16 || Math.abs(p.y) > 12) continue
      const a = bentScreen(p.x - TW / 2, p.y - TH / 2)
      const b = bentScreen(p.x + TW / 2, p.y + TH / 2)
      if (sx >= Math.min(a.x, b.x) && sx <= Math.max(a.x, b.x) && sy >= Math.min(a.y, b.y) && sy <= Math.max(a.y, b.y)) {
        const z = p.x * p.x + p.y * p.y
        if (z < bestZ) {
          bestZ = z
          best = it.tile
        }
      }
    }
    return best
  }
  const setHover = (i: number | null) => {
    if (i === hovered) return
    hovered = i
    canvas.style.cursor = dragging ? 'grabbing' : i !== null ? 'pointer' : 'grab'
    cb.onHover(i)
    stage.invalidate(20)
  }

  // Input
  const unitsPerPx = () => (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / stage.size.h
  let down: { x: number; y: number; id: number } | null = null
  let prev = { x: 0, y: 0, t: 0 }
  let moved = false
  const rect = () => canvas.getBoundingClientRect()
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    down = { x: e.clientX, y: e.clientY, id: e.pointerId }
    prev = { x: e.clientX, y: e.clientY, t: performance.now() }
    moved = false
    glide = null
    vel.x = vel.y = 0
    lastInput = performance.now()
  }
  const onMove = (e: PointerEvent) => {
    if (down && e.pointerId === down.id) {
      if (!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
        moved = true
        dragging = true
        canvas.setPointerCapture(e.pointerId)
        setHover(null)
        canvas.style.cursor = 'grabbing'
        cb.onMove()
      }
      if (moved) {
        const now = performance.now()
        const u = unitsPerPx()
        const dx = (e.clientX - prev.x) * u
        const dy = -(e.clientY - prev.y) * u
        const dts = Math.max(1, now - prev.t) / 1000
        off.x += dx
        off.y += dy
        vel.x = vel.x * 0.5 + (dx / dts) * 0.5
        vel.y = vel.y * 0.5 + (dy / dts) * 0.5
        prev = { x: e.clientX, y: e.clientY, t: now }
        lastInput = now
        stage.invalidate(2)
      }
      return
    }
    if (e.pointerType === 'mouse') {
      const r = rect()
      setHover(pick(e.clientX - r.left, e.clientY - r.top))
    }
  }
  const onUp = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return
    down = null
    dragging = false
    lastInput = performance.now()
    canvas.style.cursor = hovered !== null ? 'pointer' : 'grab'
    if (moved) {
      if (performance.now() - prev.t > 90) vel.x = vel.y = 0
      return
    }
    const r = rect()
    const i = pick(e.clientX - r.left, e.clientY - r.top)
    if (i !== null) cb.onOpen(i)
  }
  const onWheel = (e: WheelEvent) => {
    e.preventDefault()
    glide = null
    const u = unitsPerPx() * (e.deltaMode === 1 ? 32 : 1)
    off.x -= (e.shiftKey ? e.deltaY : e.deltaX) * u
    off.y += (e.shiftKey ? 0 : e.deltaY) * u
    vel.x = vel.y = 0
    lastInput = performance.now()
    cb.onMove()
    stage.invalidate(3)
  }
  const onLeave = () => {
    if (!down) setHover(null)
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.style.cursor = 'grab'

  return {
    focusTile(i) {
      // Of all copies of tile i, glide to the one nearest the centre.
      let best = { x: 0, y: 0, d: Infinity }
      for (const it of insts) {
        if (it.tile !== i) continue
        const p = it.mesh.position
        const d = p.x * p.x + p.y * p.y
        if (d < best.d) best = { x: p.x, y: p.y, d }
      }
      const from = glide ?? off
      glide = { x: from.x - best.x, y: from.y - best.y }
      hovered = i
      lastInput = performance.now()
      stage.invalidate(30)
    },
    nudge(dx, dy) {
      const from = glide ?? off
      glide = { x: from.x + dx * CW, y: from.y + dy * CH }
      lastInput = performance.now()
      cb.onMove()
      stage.invalidate(30)
    },
    setPaused(p, r) {
      paused = p
      reduced = r
      stage.setPaused(p || r)
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('wheel', onWheel)
      for (const m of mats) m.uniforms.uMap.value.dispose()
      stage.dispose()
    },
  }
}
