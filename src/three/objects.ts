import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { chrome, foil, lacquer, porcelain } from './materials'

/* Small sculptures: the loader's spiral and the view picker's objects. */

const GOLDEN = Math.PI * (3 - Math.sqrt(5))

/** The loading spiral: chrome and foil blocks wound up a helix. Each block
 * starts hidden; `show(n)` reveals the first n with a springy scale. */
export function createHelix(count = 96) {
  const group = new THREE.Group()
  const geo = new RoundedBoxGeometry(0.34, 0.34, 0.34, 3, 0.08)
  const mats = [chrome(), foil(), porcelain()]
  const blocks: { mesh: THREE.Mesh; born: number }[] = []
  for (let i = 0; i < count; i++) {
    const t = i / count
    const a = i * 0.42
    const r = 1.1 + Math.sin(t * Math.PI) * 1.1
    const mesh = new THREE.Mesh(geo, mats[i % 7 === 0 ? 1 : i % 3 === 0 ? 2 : 0])
    mesh.position.set(Math.cos(a) * r, (t - 0.5) * 5.6, Math.sin(a) * r)
    mesh.rotation.set(a, a * 0.6, 0)
    mesh.scale.setScalar(0.0001)
    group.add(mesh)
    blocks.push({ mesh, born: -1 })
  }
  let shown = 0
  return {
    group,
    show(n: number, now: number) {
      while (shown < Math.min(n, count)) blocks[shown++].born = now
    },
    /** Returns true while blocks are still popping in. */
    update(now: number) {
      let moving = false
      for (const b of blocks) {
        if (b.born < 0) continue
        const k = Math.min(1, (now - b.born) / 0.5)
        // A damped overshoot, like the CSS spring.
        const s = k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(9 * k)
        b.mesh.scale.setScalar(Math.max(0.0001, s))
        if (k < 1) moving = true
      }
      return moving
    },
  }
}

/** Gallery: a curved wall of glossy photo tiles (the real game thumbnails),
 * with a few chrome and foil tiles between them. */
export function createTileWall(images: string[] = [], onLoad?: () => void) {
  const group = new THREE.Group()
  const geo = new RoundedBoxGeometry(1.1, 0.62, 0.06, 4, 0.05)
  const loader = new THREE.TextureLoader()
  const photos = images.map((src) => {
    const map = loader.load(src, onLoad)
    map.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 })
  })
  const metal = [chrome(), foil(), porcelain()]
  let p = 0
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const special = (r * 4 + c) % 5 === 2
      const mat = !special && photos.length ? photos[p++ % photos.length] : metal[(r + c) % 3]
      const m = new THREE.Mesh(geo, mat)
      const a = (c - 1.5) * 0.36
      m.position.set(Math.sin(a) * 3.2, (r - 1.5) * 0.76, Math.cos(a) * 3.2 - 3.2)
      m.rotation.y = a
      group.add(m)
    }
  }
  return group
}

/** Classic: a stack of porcelain pages held by a chrome clip. */
export function createPageStack() {
  const group = new THREE.Group()
  const page = new RoundedBoxGeometry(2.1, 2.8, 0.06, 4, 0.05)
  const mat = porcelain()
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(page, mat)
    m.position.set(i * 0.05, -i * 0.04, -i * 0.12)
    m.rotation.z = (i - 2) * 0.035
    group.add(m)
  }
  const lines = new RoundedBoxGeometry(1.3, 0.09, 0.02, 2, 0.03)
  const ink = lacquer()
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(lines, ink)
    l.scale.x = i === 0 ? 1 : 0.55 + ((i * 37) % 40) / 100
    l.position.set(-0.35 + (1 - l.scale.x) * -0.65, 0.95 - i * 0.3 - (i ? 0.2 : 0), 0.045)
    group.add(l)
  }
  const clip = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 12, 48, Math.PI * 1.4), chrome())
  clip.position.set(0, 1.45, 0.02)
  clip.rotation.z = -0.2 * Math.PI
  group.add(clip)
  return group
}

/** A small foil marigold of rounded parts on the golden-angle spiral. */
export function createFlower(count = 70) {
  const group = new THREE.Group()
  const geo = new RoundedBoxGeometry(0.2, 0.2, 0.2, 2, 0.05)
  const mats = [foil(), chrome()]
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const r = 1.4 * Math.sqrt(t)
    const a = i * GOLDEN
    const m = new THREE.Mesh(geo, mats[i % 4 === 0 ? 1 : 0])
    m.position.set(Math.cos(a) * r, Math.sin(a) * r, -t * 0.4)
    m.rotation.z = a
    m.scale.setScalar(0.6 + 0.7 * Math.sqrt(t))
    group.add(m)
  }
  return group
}
