import * as THREE from 'three'
import { Spring } from '../../lib/spring'
import { createAstronaut } from '../../three/astronaut'
import { createStage, cssVar } from '../../three/stage'
import { softwareGL } from '../../three/webgl'

/* ------------------------------------------------------------------------
   Zero gravity scene.

   - The porcelain astronaut floats at the centre on its chrome tether.
   - Every project is a card on a tilted ring around it. Cards face the
     camera; the ones behind fade into the dusk fog.
   - Drag to spin the ring (with inertia). Hover a card to stop and lift it;
     click to open. The page's project list can bring a card to the front.
   - Dust drifts through. Paused motion freezes everything that moves on its
     own, and frames are drawn only when something changes.
   ------------------------------------------------------------------------ */

export type CardData = { id: string; title: string; meta: string; image?: string }

export type SceneOptions = {
  canvas: HTMLCanvasElement
  cards: CardData[]
  modelUrl?: string
  onHover: (id: string | null) => void
  onSelect: (id: string) => void
  onContextLost: () => void
}

export type SceneApi = {
  setPaused: (paused: boolean, reduced: boolean) => void
  focus: (id: string | null) => void
  dispose: () => void
}

const FONT = (w: number, px: number) => `${w} ${px}px "Hanken Grotesk", system-ui, sans-serif`

function ellipsis(g: CanvasRenderingContext2D, text: string, max: number) {
  if (g.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

/** A card: picture on top, title and role on a frosted porcelain base. */
function cardTexture(card: CardData, delay: number, onReady: () => void) {
  const W = 640
  const H = 470
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const draw = (img?: HTMLImageElement) => {
    g.clearRect(0, 0, W, H)
    g.beginPath()
    g.roundRect(0, 0, W, H, 30)
    const base = g.createLinearGradient(0, 0, 0, H)
    base.addColorStop(0, '#eef1f2')
    base.addColorStop(1, '#cdd3d6')
    g.fillStyle = base
    g.fill()
    const iw = W - 32
    const ih = Math.round((iw * 9) / 16)
    g.save()
    g.beginPath()
    g.roundRect(16, 16, iw, ih, 20)
    g.clip()
    if (img) g.drawImage(img, 16, 16, iw, ih)
    else {
      const ch = g.createLinearGradient(0, 16, 0, 16 + ih)
      ;['#f4f6f7', '#c9d0d3', '#98a2a7', '#e2e7e9'].forEach((s, i, a) => ch.addColorStop(i / (a.length - 1), s))
      g.fillStyle = ch
      g.fillRect(16, 16, iw, ih)
      g.fillStyle = '#0e1215'
      g.font = FONT(500, 58)
      g.fillText(ellipsis(g, card.title, iw - 60), 44, 110)
    }
    g.restore()
    g.fillStyle = '#0e1215'
    g.font = FONT(560, 32)
    g.fillText(ellipsis(g, card.title, W - 56), 28, ih + 70)
    g.fillStyle = '#353d43'
    g.font = FONT(450, 24)
    g.fillText(ellipsis(g, card.meta, W - 56), 28, ih + 106)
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

export function createScene(opts: SceneOptions): SceneApi {
  const { canvas, cards } = opts
  const stage = createStage(canvas, { fov: 34, fog: '--scene-dusk-fog', fogNear: 18, fogFar: 46, exposure: 1.1, onContextLost: opts.onContextLost })
  const { scene, camera, renderer } = stage

  // A low key light from the upper left, a cool rim from behind.
  const key = new THREE.DirectionalLight('#fff2e2', 1.6)
  key.position.set(-6, 8, 9)
  scene.add(key)
  const rim = new THREE.DirectionalLight('#cfe0ff', 1.4)
  rim.position.set(7, 2, -8)
  scene.add(rim)

  // A faceted moon along the bottom edge.
  const moon = new THREE.Mesh(
    new THREE.IcosahedronGeometry(30, 4),
    new THREE.MeshPhysicalMaterial({ color: '#9aa4aa', roughness: 0.85, metalness: 0.1, flatShading: true }),
  )
  moon.position.set(4, -41, -16)
  scene.add(moon)

  const astro = createAstronaut()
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
        model.position.sub(new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()))
        character.remove(astro.root)
        character.add(model)
        stage.invalidate(2)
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
  const DUST = 480
  const pos = new Float32Array(DUST * 3)
  for (let i = 0; i < DUST; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 46
    pos[i * 3 + 1] = (Math.random() - 0.5) * 26
    pos[i * 3 + 2] = -22 + Math.random() * 30
  }
  const dustGeo = new THREE.BufferGeometry()
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: new THREE.Color(cssVar('--scene-dust', '#f2f4f5')),
      size: 0.1,
      map: new THREE.CanvasTexture(dot),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  )
  scene.add(dust)

  // The ring of cards.
  const ring = new THREE.Group()
  ring.rotation.set(0.3, 0, -0.09)
  scene.add(ring)
  const orbitDots = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 180 }, (_, i) => {
        const a = (i / 180) * Math.PI * 2
        return new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
      }),
    ),
    new THREE.PointsMaterial({ color: '#e9edef', size: 0.05, transparent: true, opacity: 0.4, depthWrite: false }),
  )
  ring.add(orbitDots)

  const cardW = 2.05
  const cardH = (cardW * 470) / 640
  const cardGeo = new THREE.PlaneGeometry(cardW, cardH)
  const items = cards.map((c, i) => {
    const mat = new THREE.MeshBasicMaterial({
      map: cardTexture(c, 60 + i * 40, () => stage.invalidate(2)),
      transparent: true,
      toneMapped: false,
    })
    mat.map!.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const mesh = new THREE.Mesh(cardGeo, mat)
    mesh.userData.id = c.id
    ring.add(mesh)
    return { id: c.id, mesh, mat, angle: (i / cards.length) * Math.PI * 2, lift: new Spring(1, 220, 22) }
  })

  let radius = 5.2
  let cardScale = 1
  let paused = false
  let reduced = false
  let hovered: string | null = null
  let focused: string | null = null
  const orbit = new Spring(0, 40, 13)
  let spin = 0
  const lookX = new Spring(0, 60, 14)
  const lookY = new Spring(0, 60, 14)

  stage.onResize((w, h) => {
    const aspect = w / h
    radius = aspect < 0.8 ? 3.1 : aspect < 1.2 ? 4.4 : 5.2
    cardScale = aspect < 0.8 ? 0.82 : 1
    orbitDots.scale.setScalar(radius)
    const halfW = radius + cardW * 0.55 * cardScale
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const dist = Math.max(15.5, halfW / (tan * aspect) + 2)
    camera.position.set(0, 0.9, dist)
    camera.lookAt(0, aspect < 0.8 ? -0.6 : 0, 0)
  })

  // Input: drag to spin, hover to lift, click to open.
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  let down: { x: number; id: number; moved: boolean } | null = null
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
    stage.invalidate(30)
  }
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, id: e.pointerId, moved: false }
    lastX = e.clientX
    lastT = performance.now()
    spin = 0
  }
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    lookX.target = ((e.clientX - r.left) / r.width - 0.5) * 0.7
    lookY.target = ((e.clientY - r.top) / r.height - 0.5) * 0.35
    stage.invalidate(20)
    if (down && e.pointerId === down.id) {
      if (!down.moved && Math.abs(e.clientX - down.x) > 6) {
        down.moved = true
        canvas.setPointerCapture(e.pointerId)
        canvas.style.cursor = 'grabbing'
        setHover(null)
      }
      if (down.moved) {
        const now = performance.now()
        const delta = (e.clientX - lastX) * 0.0065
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

  const tmp = new THREE.Vector3()
  const inv = new THREE.Quaternion()
  stage.onFrame((dt, t) => {
    const still = paused || reduced || softwareGL()
    const holding = hovered !== null || focused !== null || down !== null
    let moving = false
    if (!down) {
      if (focused) {
        if (reduced) orbit.snap()
        else orbit.step(dt)
        if (!orbit.settled) moving = true
      } else {
        spin *= Math.exp(-dt * 2.2)
        const base = still || holding ? 0 : 0.085
        orbit.value += (base + spin) * dt
        orbit.target = orbit.value
        orbit.velocity = 0
      }
    }
    if (Math.abs(spin) > 0.002 || down) moving = true

    character.position.y = 0.35 + Math.sin(t * 0.6) * 0.28
    character.rotation.z = Math.sin(t * 0.37) * 0.11
    lookX.step(dt)
    lookY.step(dt)
    if (!lookX.settled || !lookY.settled) moving = true
    character.rotation.y = -0.35 + Math.sin(t * 0.21) * 0.35 + lookX.value
    character.rotation.x = Math.sin(t * 0.29) * 0.07 + lookY.value
    astro.animate(t, lookX.value)
    dust.rotation.y = t * 0.012
    dust.position.y = Math.sin(t * 0.1) * 0.6
    moon.rotation.y = t * 0.01

    ring.updateMatrixWorld()
    ring.getWorldQuaternion(inv).invert()
    for (const it of items) {
      const a = it.angle + orbit.value
      it.mesh.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
      it.mesh.quaternion.copy(inv).multiply(camera.quaternion)
      it.lift.target = it.id === hovered || it.id === focused ? 1.16 : 1
      if (reduced) it.lift.snap()
      else it.lift.step(dt)
      if (!it.lift.settled) moving = true
      it.mesh.getWorldPosition(tmp)
      const front = THREE.MathUtils.clamp((tmp.z + radius) / (2 * radius), 0, 1)
      it.mesh.scale.setScalar(cardScale * it.lift.value * (0.78 + 0.22 * front))
      it.mat.opacity = 0.45 + 0.55 * front
      it.mesh.renderOrder = Math.round(front * 100)
    }
    return moving
  })

  return {
    setPaused(p, r) {
      paused = p
      reduced = r
      stage.setPaused(p || r)
    },
    focus(id) {
      focused = id
      if (id) {
        const it = items.find((i) => i.id === id)
        if (it) {
          let target = Math.PI / 2 - it.angle
          const two = Math.PI * 2
          target += Math.round((orbit.value - target) / two) * two
          orbit.target = target
          spin = 0
          if (reduced) orbit.snap(target)
        }
      }
      stage.invalidate(30)
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      stage.dispose()
    },
  }
}
