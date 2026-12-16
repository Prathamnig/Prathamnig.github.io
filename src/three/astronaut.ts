import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { chrome, foil, lacquer, porcelain, satin, smokedGlass } from './materials'

/** An original blocky astronaut: glazed porcelain suit, smoked-glass visor
 * with a foil sheen, chrome trim, lacquer gloves and boots, and a chrome
 * tether that spirals away behind it. */
export function createAstronaut() {
  const suit = porcelain()
  const trim = satin()
  const dark = lacquer()
  const metal = chrome()
  const box = (w: number, h: number, d: number, r: number, m: THREE.Material) =>
    new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, r), m)

  const root = new THREE.Group()
  root.add(box(1.7, 2, 1.1, 0.26, suit))
  const belt = box(1.78, 0.24, 1.18, 0.1, metal)
  belt.position.y = -0.62
  root.add(belt)
  const panel = box(0.7, 0.46, 0.12, 0.06, foil())
  panel.position.set(0, 0.38, 0.57)
  root.add(panel)
  const pack = box(1.42, 1.66, 0.64, 0.22, trim)
  pack.position.set(0, 0.12, -0.86)
  root.add(pack)

  const head = new THREE.Group()
  head.position.y = 1.92
  root.add(head)
  head.add(box(1.58, 1.44, 1.48, 0.42, suit))
  const visor = box(1.2, 0.76, 0.26, 0.16, smokedGlass())
  visor.position.set(0, 0.04, 0.67)
  head.add(visor)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 12, 64), metal)
  rim.scale.set(1, 0.68, 1)
  rim.position.set(0, 0.04, 0.74)
  head.add(rim)
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 12), metal)
  antenna.position.set(0.52, 0.95, 0)
  head.add(antenna)
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), foil())
  bulb.position.set(0.52, 1.25, 0)
  head.add(bulb)

  const limb = (x: number, y: number, w: number, h: number) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, y, 0)
    const m = box(w, h, w, w * 0.34, suit)
    m.position.y = -h / 2
    pivot.add(m)
    const ring = box(w * 1.08, w * 0.16, w * 1.08, w * 0.06, metal)
    ring.position.y = -h + w * 0.55
    pivot.add(ring)
    const end = box(w * 1.06, w * 0.6, w * 1.06, w * 0.24, dark)
    end.position.y = -h + w * 0.2
    pivot.add(end)
    root.add(pivot)
    return pivot
  }
  const armL = limb(-1.15, 0.8, 0.6, 1.62)
  const armR = limb(1.15, 0.8, 0.6, 1.62)
  const legL = limb(-0.46, -0.9, 0.72, 1.76)
  const legR = limb(0.46, -0.9, 0.72, 1.76)

  // The tether: a chrome cable spiralling away from the backpack.
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 180; i++) {
    const t = i / 180
    const a = t * Math.PI * 5
    const r = 0.25 + t * 2.7
    pts.push(new THREE.Vector3(Math.cos(a) * r, -0.2 - t * 7.5, -1.18 - t * 3 + Math.sin(a) * r * 0.6))
  }
  root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.06, 10), metal))

  /** Drift the limbs; t is seconds of unpaused time. */
  const animate = (t: number, lookX = 0) => {
    head.rotation.y = lookX * 0.6
    armL.rotation.set(Math.sin(t * 0.8) * 0.18 + 0.1, 0, -0.55 + Math.sin(t * 0.5) * 0.12)
    armR.rotation.set(Math.sin(t * 0.7 + 1) * 0.18 - 0.2, 0, 0.7 + Math.sin(t * 0.55 + 2) * 0.12)
    legL.rotation.set(0.35 + Math.sin(t * 0.6) * 0.15, 0, -0.08)
    legR.rotation.set(-0.1 + Math.sin(t * 0.6 + 1.6) * 0.15, 0, 0.1)
  }
  animate(0)
  return { root, animate }
}
