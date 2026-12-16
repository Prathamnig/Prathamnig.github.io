import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Spring } from '../../lib/spring'

/* ------------------------------------------------------------------------
   Zero gravity scene (plain three.js, loaded only for this view).

   - An original blocky astronaut floats at the centre, tethered by a
     spiral cable, bobbing and tumbling slowly.
   - Every project is a card on a tilted ring around it. Cards always face
     the camera; the ones behind dim a little.
   - Drag to spin the ring (with inertia). Hover a card to stop the ring and
     lift the card; click to open it. The page's project list can also
     bring a card to the front.
   - Dust drifts through. When motion is paused nothing moves on its own,
     and frames are only drawn when something changes.
   ------------------------------------------------------------------------ */

export type CardData = { id: string; title: string; meta: string; image?: string }

export type SceneOptions = {
  canvas: HTMLCanvasElement
  cards: CardData[]
  /** Character model (.glb URL). Empty: the built-in astronaut. */
  modelUrl?: string
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
  onContextLost: () => void
}

export type SceneApi = {
  setPaused: (paused: boolean, reduced: boolean) => void
  /** Bring a card to the front and lift it (null: let go). */
  focus: (id: string | null) => void
  dispose: () => void
}

const css = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

/** Draws a project card (picture and title) into a texture. The drawing waits
 * delay ms so ten cards don't all paint in one long task. */
function cardTexture(card: CardData, delay: number, onReady: () => void): THREE.CanvasTexture {
  const W = 640
  const H = 460
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace

  const round = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
  }
  const fontStack = getComputedStyle(document.body).fontFamily
  const draw = (img?: HTMLImageElement) => {
    g.clearRect(0, 0, W, H)
    round(0, 0, W, H, 34)
    g.fillStyle = css('--white', '#f8fafa')
    g.fill()
    const ix = 18
    const iy = 18
    const iw = W - 36
    const ih = Math.round((iw * 9) / 16)
    g.save()
    round(ix, iy, iw, ih, 22)
    g.clip()
    if (img) {
      g.drawImage(img, ix, iy, iw, ih)
    } else {
      g.fillStyle = css('--marigold', '#ffae1a')
      g.fillRect(ix, iy, iw, ih)
      g.fillStyle = css('--on-marigold', '#15191b')
      g.font = `800 54px ${css('--font-display', 'sans-serif')}`
      wrap(g, card.title, ix + 30, iy + 78, iw - 60, 56)
    }
    g.restore()
    g.fillStyle = css('--graphite', '#15191b')
    g.font = `650 30px ${fontStack}`
    g.fillText(ellipsis(g, card.title, W - 48), 24, ih + 66)
    g.fillStyle = css('--slate', '#56636a')
    g.font = `500 23px ${fontStack}`
    g.fillText(ellipsis(g, card.meta, W - 48), 24, ih + 100)
    tex.needsUpdate = true
    onReady()
  }
  window.setTimeout(() => {
    draw()
    if (card.image) {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => draw(img)
      img.src = card.image
    }
  }, delay)
  return tex
}

function ellipsis(g: CanvasRenderingContext2D, text: string, max: number) {
  if (g.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  let line = ''
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word
    if (g.measureText(test).width > max && line) {
      g.fillText(line, x, y)
      line = word
      y += lh
    } else line = test
  }
  g.fillText(line, x, y)
}

/** The original astronaut: rounded blocks, a visor and a marigold chest
 * panel. Returns the group and its limbs so they can drift. */
function astronaut() {
  const suit = new THREE.MeshStandardMaterial({ color: css('--scene-suit', '#eef1f2'), roughness: 0.55 })
  const trim = new THREE.MeshStandardMaterial({ color: '#c3ccce', roughness: 0.7 })
  const dark = new THREE.MeshStandardMaterial({ color: '#2a3338', roughness: 0.6 })
  const accent = new THREE.MeshStandardMaterial({
    color: css('--marigold', '#ffae1a'),
    roughness: 0.4,
    emissive: css('--marigold-deep', '#e07b00'),
    emissiveIntensity: 0.25,
  })
  const visor = new THREE.MeshStandardMaterial({ color: css('--scene-visor', '#16222c'), roughness: 0.12, metalness: 0.7 })
  const box = (w: number, h: number, d: number, r: number, m: THREE.Material) =>
    new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m)

  const root = new THREE.Group()
  const torso = box(1.7, 2, 1.1, 0.24, suit)
  root.add(torso)
  const belt = box(1.76, 0.26, 1.16, 0.1, trim)
  belt.position.y = -0.62
  root.add(belt)
  const panel = box(0.66, 0.44, 0.12, 0.06, accent)
  panel.position.set(0, 0.36, 0.56)
  root.add(panel)
  for (let i = 0; i < 3; i++) {
    const b = box(0.12, 0.12, 0.06, 0.03, dark)
    b.position.set(-0.18 + i * 0.18, 0.36, 0.64)
    root.add(b)
  }
  const pack = box(1.4, 1.65, 0.62, 0.2, trim)
  pack.position.set(0, 0.12, -0.84)
  root.add(pack)

  const head = new THREE.Group()
  head.position.y = 1.9
  root.add(head)
  head.add(box(1.56, 1.42, 1.46, 0.38, suit))
  const v = box(1.18, 0.74, 0.24, 0.14, visor)
  v.position.set(0, 0.04, 0.66)
  head.add(v)
  const glint = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.07),
    new THREE.MeshBasicMaterial({ color: css('--marigold-light', '#ffc65a') }),
  )
  glint.position.set(0.22, 0.22, 0.785)
  glint.rotation.z = -0.5
  head.add(glint)
  const antenna = box(0.08, 0.5, 0.08, 0.03, trim)
  antenna.position.set(0.5, 0.9, 0)
  head.add(antenna)
  const bulb = box(0.18, 0.18, 0.18, 0.08, accent)
  bulb.position.set(0.5, 1.18, 0)
  head.add(bulb)

  const limb = (x: number, y: number, w: number, h: number, mat: THREE.Material, end: THREE.Material) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, y, 0)
    const m = box(w, h, w, w * 0.32, mat)
    m.position.y = -h / 2
    pivot.add(m)
    const e = box(w * 1.06, w * 0.62, w * 1.06, w * 0.24, end)
    e.position.y = -h + w * 0.2
    pivot.add(e)
    root.add(pivot)
    return pivot
  }
  const armL = limb(-1.14, 0.8, 0.6, 1.62, suit, dark)
  const armR = limb(1.14, 0.8, 0.6, 1.62, suit, dark)
  const legL = limb(-0.46, -0.9, 0.72, 1.76, suit, dark)
  const legR = limb(0.46, -0.9, 0.72, 1.76, suit, dark)

  // The tether: a cable spiralling away from the backpack.
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 160; i++) {
    const t = i / 160
    const a = t * Math.PI * 5
    const r = 0.25 + t * 2.6
    pts.push(new THREE.Vector3(Math.cos(a) * r, -0.2 - t * 7.5, -1.15 - t * 3 + Math.sin(a) * r * 0.6))
  }
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.055, 8),
    new THREE.MeshStandardMaterial({ color: css('--marigold', '#ffae1a'), roughness: 0.5 }),
  )
  root.add(cable)

  return { root, head, armL, armR, legL, legR }
}

export function createScene(opts: SceneOptions): SceneApi {
  const { canvas, cards } = opts
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  // Frames left to draw. Anything that changes the picture raises it.
  let dirty = 2

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200)

  // Light: a warm sun from the upper left, a cool rim from behind.
  scene.add(new THREE.HemisphereLight(0xe4ecef, new THREE.Color(css('--void', '#0b1220')), 0.75))
  const key = new THREE.DirectionalLight(new THREE.Color(css('--scene-key', '#ffe2b0')), 1.9)
  key.position.set(-6, 8, 9)
  scene.add(key)
  const rim = new THREE.DirectionalLight(new THREE.Color(css('--scene-rim', '#8fb4ff')), 1.7)
  rim.position.set(7, 2, -8)
  scene.add(rim)

  // A faceted moon along the bottom edge.
  const moon = new THREE.Mesh(
    new THREE.IcosahedronGeometry(30, 4),
    new THREE.MeshStandardMaterial({ color: css('--scene-moon', '#c9d1d2'), roughness: 1, flatShading: true }),
  )
  moon.position.set(4, -41, -16)
  scene.add(moon)

  // Character
  const astro = astronaut()
  const character = new THREE.Group()
  character.add(astro.root)
  character.rotation.y = -0.35
  scene.add(character)
  if (opts.modelUrl) {
    void import('three/examples/jsm/loaders/GLTFLoader.js').then(({ GLTFLoader }) => {
      new GLTFLoader().load(opts.modelUrl!, (gltf) => {
        const model = gltf.scene
        const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
        model.scale.setScalar(4.6 / Math.max(size.x, size.y, size.z))
        const centre = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3())
        model.position.sub(centre)
        character.remove(astro.root)
        character.add(model)
        dirty = 2
      })
    })
  }

  // Dust: soft round motes.
  const dot = document.createElement('canvas')
  dot.width = dot.height = 32
  const dg = dot.getContext('2d')!
  const grad = dg.createRadialGradient(16, 16, 0, 16, 16, 16)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  dg.fillStyle = grad
  dg.fillRect(0, 0, 32, 32)
  const DUST = 520
  const pos = new Float32Array(DUST * 3)
  for (let i = 0; i < DUST; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 46
    pos[i * 3 + 1] = (Math.random() - 0.5) * 26
    pos[i * 3 + 2] = -22 + Math.random() * 30
  }
  const dustGeo = new THREE.BufferGeometry()
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dustTex = new THREE.CanvasTexture(dot)
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: new THREE.Color(css('--scene-dust', '#ffd48a')),
      size: 0.11,
      map: dustTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  )
  scene.add(dust)

  // The ring of cards.
  const ring = new THREE.Group()
  ring.rotation.set(0.3, 0, -0.09)
  scene.add(ring)
  // The orbit path: a faint dotted ellipse drawn under the cards.
  const orbitLine = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 160 }, (_, i) => {
        const a = (i / 160) * Math.PI * 2
        return new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
      }),
    ),
    new THREE.PointsMaterial({ color: new THREE.Color(css('--night-text', '#e9eef0')), size: 0.05, transparent: true, opacity: 0.35, depthWrite: false }),
  )
  orbitLine.renderOrder = -1
  ring.add(orbitLine)

  const cardW = 2.05
  const cardH = (cardW * 460) / 640
  const cardGeo = new THREE.PlaneGeometry(cardW, cardH)
  const items = cards.map((c, i) => {
    const mat = new THREE.MeshBasicMaterial({
      map: cardTexture(c, 60 + i * 40, () => (dirty = 2)),
      transparent: true,
    })
    const mesh = new THREE.Mesh(cardGeo, mat)
    mesh.userData.id = c.id
    ring.add(mesh)
    return { id: c.id, mesh, mat, angle: (i / cards.length) * Math.PI * 2, lift: new Spring(1, 220, 22) }
  })
  for (const it of items) it.mat.map!.anisotropy = renderer.capabilities.getMaxAnisotropy()

  // State
  let radius = 5.2
  let cardScale = 1
  let paused = false
  let reduced = false
  let hovered: string | null = null
  let focused: string | null = null
  const orbit = new Spring(0, 40, 13)
  let spin = 0 // angular velocity from drags
  const lookX = new Spring(0, 60, 14)
  const lookY = new Spring(0, 60, 14)
  let time = 0

  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Narrow screens: a tighter ring and a camera that steps back to fit it.
    radius = camera.aspect < 0.8 ? 3.1 : camera.aspect < 1.2 ? 4.4 : 5.2
    cardScale = camera.aspect < 0.8 ? 0.82 : 1
    orbitLine.scale.setScalar(radius)
    const halfW = radius + cardW * 0.55 * cardScale
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const dist = Math.max(15.5, halfW / (tan * camera.aspect) + 2)
    camera.position.set(0, 0.9, dist)
    camera.lookAt(0, camera.aspect < 0.8 ? -0.6 : 0, 0)
    camera.updateProjectionMatrix()
    dirty = 2
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()

  // Input: drag to spin, hover to lift, click to open.
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  let down: { x: number; t: number; id: number; moved: boolean } | null = null
  let lastX = 0
  let lastT = 0
  const pick = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(
      items.map((i) => i.mesh),
      false,
    )[0]
    return (hit?.object.userData.id as string | undefined) ?? null
  }
  const setHover = (id: string | null) => {
    if (id === hovered) return
    hovered = id
    canvas.style.cursor = id ? 'pointer' : down?.moved ? 'grabbing' : 'grab'
    opts.onHover(id)
    dirty = 30
  }
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, t: performance.now(), id: e.pointerId, moved: false }
    lastX = e.clientX
    lastT = performance.now()
    spin = 0
  }
  const onMove = (e: PointerEvent) => {
    // Pointer position steers where the astronaut looks.
    const r = canvas.getBoundingClientRect()
    lookX.target = ((e.clientX - r.left) / r.width - 0.5) * 0.7
    lookY.target = ((e.clientY - r.top) / r.height - 0.5) * 0.35
    dirty = Math.max(dirty, 20)
    if (down && e.pointerId === down.id) {
      if (!down.moved && Math.abs(e.clientX - down.x) > 6) {
        down.moved = true
        canvas.setPointerCapture(e.pointerId)
        canvas.style.cursor = 'grabbing'
        setHover(null)
      }
      if (down.moved) {
        const now = performance.now()
        const dx = e.clientX - lastX
        const delta = dx * 0.0065
        orbit.value += delta
        orbit.target = orbit.value
        spin = spin * 0.5 + (delta / Math.max(0.008, (now - lastT) / 1000)) * 0.5
        lastX = e.clientX
        lastT = now
        focused = null
      }
      return
    }
    if (e.pointerType === 'mouse') setHover(pick(e))
  }
  const onUp = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return
    const wasDrag = down.moved
    down = null
    canvas.style.cursor = hovered ? 'pointer' : 'grab'
    if (wasDrag) {
      if (performance.now() - lastT > 90) spin = 0
      return
    }
    const id = pick(e)
    if (id) {
      // Touch: first tap lifts the card, second tap opens it.
      if (e.pointerType !== 'mouse' && hovered !== id) setHover(id)
      else opts.onSelect(id)
    } else setHover(null)
  }
  const onLeave = () => {
    if (!down) setHover(null)
    lookX.target = lookY.target = 0
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointerleave', onLeave)
  canvas.style.cursor = 'grab'

  const onLost = (e: Event) => {
    e.preventDefault()
    opts.onContextLost()
  }
  canvas.addEventListener('webglcontextlost', onLost)

  // Frame loop
  const tmp = new THREE.Vector3()
  const inv = new THREE.Quaternion()
  let raf = 0
  let last = performance.now()
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (document.hidden) return
    const still = paused || reduced
    const holding = hovered !== null || focused !== null || down !== null

    if (!still) time += dt

    // Ring: steady drift, drag inertia, or a spring toward a focused card.
    if (!down) {
      if (focused) {
        orbit.step(dt)
      } else {
        spin *= Math.exp(-dt * 2.2)
        const base = still || holding ? 0 : 0.085
        orbit.value += (base + spin) * dt
        orbit.target = orbit.value
        orbit.velocity = 0
      }
    }
    if (Math.abs(spin) > 0.002 || (focused && !orbit.settled) || down) dirty = Math.max(dirty, 2)

    // Character drift
    const t = time
    character.position.y = 0.35 + Math.sin(t * 0.6) * 0.28
    character.rotation.z = Math.sin(t * 0.37) * 0.11
    lookX.step(dt)
    lookY.step(dt)
    character.rotation.y = -0.35 + Math.sin(t * 0.21) * 0.35 + lookX.value
    character.rotation.x = Math.sin(t * 0.29) * 0.07 + lookY.value
    astro.head.rotation.y = lookX.value * 0.6
    astro.armL.rotation.set(Math.sin(t * 0.8) * 0.18 + 0.1, 0, -0.55 + Math.sin(t * 0.5) * 0.12)
    astro.armR.rotation.set(Math.sin(t * 0.7 + 1) * 0.18 - 0.2, 0, 0.7 + Math.sin(t * 0.55 + 2) * 0.12)
    astro.legL.rotation.set(0.35 + Math.sin(t * 0.6) * 0.15, 0, -0.08)
    astro.legR.rotation.set(-0.1 + Math.sin(t * 0.6 + 1.6) * 0.15, 0, 0.1)
    dust.rotation.y = t * 0.012
    dust.position.y = Math.sin(t * 0.1) * 0.6
    moon.rotation.y = t * 0.01

    // Cards: place on the ring, face the camera, lift the active one.
    ring.updateMatrixWorld()
    ring.getWorldQuaternion(inv).invert()
    for (const it of items) {
      const a = it.angle + orbit.value
      it.mesh.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
      it.mesh.quaternion.copy(inv).multiply(camera.quaternion)
      it.lift.target = it.id === hovered || it.id === focused ? 1.16 : 1
      if (reduced) it.lift.snap()
      else it.lift.step(dt)
      if (!it.lift.settled) dirty = Math.max(dirty, 2)
      it.mesh.getWorldPosition(tmp)
      // Behind the astronaut: smaller and dimmer.
      const front = THREE.MathUtils.clamp((tmp.z + radius) / (2 * radius), 0, 1)
      it.mesh.scale.setScalar(cardScale * it.lift.value * (0.78 + 0.22 * front))
      it.mat.opacity = 0.5 + 0.5 * front
      it.mesh.renderOrder = Math.round(front * 100)
    }

    if (!still) dirty = Math.max(dirty, 1)
    if (dirty > 0) {
      renderer.render(scene, camera)
      dirty -= 1
    }
  }
  // Compile the shaders in the background (where the browser supports it)
  // before the first frame, instead of stalling the page on first draw.
  let disposed = false
  void renderer
    .compileAsync(scene, camera)
    .catch(() => undefined)
    .then(() => {
      if (!disposed) raf = requestAnimationFrame(frame)
    })

  return {
    setPaused(p, r) {
      paused = p
      reduced = r
      dirty = 2
    },
    focus(id) {
      focused = id
      if (id) {
        const it = items.find((i) => i.id === id)
        if (it) {
          // The front of the ring (toward the camera) is angle pi / 2.
          let target = Math.PI / 2 - it.angle
          const two = Math.PI * 2
          target += Math.round((orbit.value - target) / two) * two
          orbit.target = target
          spin = 0
          if (reduced) orbit.snap(target)
        }
      }
      dirty = 30
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of mats) {
          ;(mat as THREE.MeshBasicMaterial).map?.dispose()
          mat.dispose()
        }
      })
      dustTex.dispose()
      renderer.dispose()
    },
  }
}

