import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { clamp, Spring } from '../lib/spring'
import { chrome, foil, lacquer, porcelain } from './materials'

/* ------------------------------------------------------------------------
   A jointed glove in glazed porcelain with a chrome cuff. A right hand, palm
   toward you: thumb on your left. Every finger has three joints that bend
   toward the palm in real depth, so a fist is a fist from any angle.

   A gesture is a set of targets (how straight each finger is, how far it
   fans out, how the wrist turns). Springs carry the hand between gestures,
   so picking a new one mid-move blends instead of restarting.
   ------------------------------------------------------------------------ */

export type FingerId = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'
export const FINGERS: FingerId[] = ['thumb', 'index', 'middle', 'ring', 'pinky']

export type Gesture = {
  /** Straightness per finger, thumb to pinky (0 = curled into the palm, 1 = straight). */
  extend: [number, number, number, number, number]
  /** Extra fan-out in degrees per finger. */
  spread?: [number, number, number, number, number]
  /** Wrist roll in degrees (positive leans right). */
  wrist?: number
  /** Wrist turn toward or away from you in degrees. */
  turn?: number
}

type Shape = { x: number; y: number; z: number; r: number; len: number[]; base: number }

const SHAPES: Record<FingerId, Shape> = {
  thumb: { x: -1.28, y: -0.35, z: 0.28, r: 0.31, len: [0.78, 0.6], base: 38 },
  index: { x: -0.92, y: 1.42, z: 0, r: 0.27, len: [0.96, 0.62, 0.5], base: 5 },
  middle: { x: -0.3, y: 1.5, z: 0, r: 0.285, len: [1.06, 0.7, 0.52], base: 1 },
  ring: { x: 0.32, y: 1.46, z: 0, r: 0.265, len: [0.98, 0.64, 0.5], base: -3 },
  pinky: { x: 0.92, y: 1.3, z: 0, r: 0.225, len: [0.76, 0.5, 0.42], base: -9 },
}

/** How far each joint bends (radians) when the finger is fully curled. */
const CURL = [1.5, 1.65, 1.15]
const THUMB_CURL = [0.55, 1.0]

export type Hand = {
  root: THREE.Group
  setGesture: (g: Gesture) => void
  /** The finger whose tip turns to foil (the open section). */
  setActive: (f: FingerId | null) => void
  /** Pointer position in -1..1, for the hand to lean toward. */
  setPointer: (x: number, y: number) => void
  /** Advance the springs; returns true while anything is still moving. */
  update: (dt: number, time: number, still: boolean) => boolean
  /** The meshes a pointer can hit, tagged with userData.finger. */
  hitTargets: THREE.Object3D[]
}

export function createHand(): Hand {
  const skin = porcelain()
  const tipFoil = foil()
  const root = new THREE.Group()
  const wrist = new THREE.Group()
  root.add(wrist)

  const palm = new THREE.Mesh(new RoundedBoxGeometry(2.6, 2.9, 0.92, 6, 0.4), skin)
  wrist.add(palm)
  // Three soft studs on the palm: a building-block glove.
  const studGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.08, 32)
  for (const x of [-0.55, 0, 0.55]) {
    const stud = new THREE.Mesh(studGeo, chrome())
    stud.rotation.x = Math.PI / 2
    stud.position.set(x, -0.35, 0.48)
    wrist.add(stud)
  }
  const cuff = new THREE.Mesh(new RoundedBoxGeometry(2.5, 1.05, 1.08, 6, 0.32), lacquer())
  cuff.position.y = -1.92
  wrist.add(cuff)
  const band = new THREE.Mesh(new RoundedBoxGeometry(2.56, 0.18, 1.14, 4, 0.08), chrome())
  band.position.y = -1.5
  wrist.add(band)

  const hitTargets: THREE.Object3D[] = []
  type Finger = { joints: THREE.Group[]; tip: THREE.Mesh; ext: Spring; spread: Spring }
  const fingers = {} as Record<FingerId, Finger>

  for (const id of FINGERS) {
    const s = SHAPES[id]
    const base = new THREE.Group()
    base.position.set(s.x, s.y, s.z)
    wrist.add(base)
    const joints: THREE.Group[] = []
    let parent: THREE.Object3D = base
    let tip!: THREE.Mesh
    s.len.forEach((L, j) => {
      const joint = new THREE.Group()
      parent.add(joint)
      const last = j === s.len.length - 1
      const r = s.r * (1 - j * 0.06)
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(r, L, 6, 20), skin)
      seg.position.y = L / 2
      seg.userData.finger = id
      joint.add(seg)
      hitTargets.push(seg)
      const next = new THREE.Group()
      next.position.y = L + r * 0.35
      joint.add(next)
      joints.push(joint)
      parent = next
      if (last) tip = seg
    })
    fingers[id] = { joints, tip, ext: new Spring(0.1, 170, 17), spread: new Spring(0, 150, 17) }
  }

  const roll = new Spring(-6, 110, 15)
  const turn = new Spring(0, 110, 15)
  const leanX = new Spring(0, 70, 13)
  const leanY = new Spring(0, 70, 13)
  let gesture: Gesture = { extend: [1, 1, 1, 1, 1] }
  let pointer = { x: 0, y: 0 }
  let age = 0

  const setActive = (f: FingerId | null) => {
    for (const id of FINGERS) fingers[id].tip.material = id === f ? tipFoil : skin
  }

  return {
    root,
    hitTargets,
    setGesture: (g) => (gesture = g),
    setActive,
    setPointer: (x, y) => (pointer = { x, y }),
    update(dt, time, still) {
      age += dt
      let moving = false
      const breathe = still ? 0 : Math.sin(time * 1.4)
      FINGERS.forEach((id, i) => {
        const f = fingers[id]
        // Open finger by finger on first show: thumb first, pinky last.
        const started = age > 0.25 + i * 0.08
        f.ext.target = started ? gesture.extend[i] : 0.08
        f.spread.target = (gesture.spread?.[i] ?? 0) + breathe * 0.9 * (i - 2)
        f.ext.step(dt)
        f.spread.step(dt)
        if (!f.ext.settled || !f.spread.settled) moving = true
        const bend = 1 - clamp(f.ext.value, -0.1, 1.1)
        const s = SHAPES[id]
        const fan = THREE.MathUtils.degToRad(s.base + f.spread.value)
        if (id === 'thumb') {
          // The thumb swings across the palm and forward as it folds.
          f.joints[0].rotation.set(bend * 0.9, -bend * 0.7, fan - bend * 1.25)
          f.joints[1].rotation.x = bend * THUMB_CURL[1]
        } else {
          f.joints[0].rotation.set(bend * CURL[0], 0, fan)
          f.joints[1].rotation.x = bend * CURL[1]
          f.joints[2].rotation.x = bend * CURL[2]
        }
      })
      roll.target = (gesture.wrist ?? 0) + breathe * 1.2
      turn.target = gesture.turn ?? 0
      leanX.target = still ? 0 : pointer.x * 0.32
      leanY.target = still ? 0 : -pointer.y * 0.22
      for (const s of [roll, turn, leanX, leanY]) {
        s.step(dt)
        if (!s.settled) moving = true
      }
      wrist.rotation.set(leanY.value, THREE.MathUtils.degToRad(turn.value) + leanX.value, THREE.MathUtils.degToRad(-roll.value))
      root.position.y = still ? 0 : Math.sin(time * 0.9) * 0.06
      return moving
    },
  }
}

/** Joint angles straight from a gesture, no springs (reduced motion). */
export function snapHand(hand: Hand) {
  for (let i = 0; i < 240; i++) hand.update(1 / 60, 0, true)
}

