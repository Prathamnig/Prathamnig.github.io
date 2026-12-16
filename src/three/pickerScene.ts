import * as THREE from 'three'
import { asset } from '../lib/media'
import type { Mode } from '../lib/modes'
import { projects } from '../lib/projects'
import { Spring } from '../lib/spring'
import { createAstronaut } from './astronaut'
import { createHand, snapHand } from './hand'
import { createPageStack, createTileWall } from './objects'
import { createStage } from './stage'

/** The view picker's scene: one object per view. Hovering or focusing a row
 * swaps the object with a spring (the old one sinks and turns away, the new
 * one rises and turns in). */
export function mountPickerScene(canvas: HTMLCanvasElement, first: Mode, reduced: boolean) {
  const stage = createStage(canvas, { fov: 30, fog: '--scene-fog', fogNear: 16, fogFar: 34 })
  stage.camera.position.set(0, 0.2, 15)

  const hand = createHand()
  hand.setGesture({ extend: [1, 1, 1, 1, 1], spread: [-6, -8, -2, 4, 10], wrist: -8, turn: -14 })
  hand.setActive('index')
  if (reduced) snapHand(hand)
  hand.root.scale.setScalar(1.05)
  const astro = createAstronaut()
  astro.root.scale.setScalar(0.92)
  const wall = createTileWall(
    projects.filter((p) => p.image).map((p) => asset(p.image!)),
    () => stage.invalidate(3),
  )
  wall.scale.setScalar(1.4)
  const objects: Record<Mode, THREE.Object3D> = {
    gallery: wall,
    hand: hand.root,
    space: astro.root,
    classic: createPageStack(),
  }
  const springs = {} as Record<Mode, Spring>
  for (const [m, o] of Object.entries(objects) as [Mode, THREE.Object3D][]) {
    const holder = new THREE.Group()
    holder.add(o)
    holder.visible = m === first
    stage.scene.add(holder)
    objects[m] = holder
    springs[m] = new Spring(m === first ? 1 : 0, 120, 15)
  }
  // A soft floor shadow so objects sit in the fog instead of floating flat.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 48),
    new THREE.MeshBasicMaterial({ color: '#2a3237', transparent: true, opacity: 0.16, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -3.4
  shadow.scale.set(1, 0.5, 1)
  stage.scene.add(shadow)

  let current: Mode = first
  const lookX = new Spring(0, 60, 13)
  const lookY = new Spring(0, 60, 13)

  stage.onResize((w, h) => {
    stage.camera.position.z = w / h < 0.9 ? 20 : 15
    // Wide screens: the object sits in the left half, beside the list.
    // Narrow: it floats between the name and the list.
    if (w >= 960) stage.camera.setViewOffset(w, h, w * 0.2, 0, w, h)
    else stage.camera.setViewOffset(w, h, 0, h * 0.04, w, h)
  })

  stage.onFrame((dt, t) => {
    let moving = false
    for (const m of Object.keys(objects) as Mode[]) {
      const s = springs[m]
      s.target = m === current ? 1 : 0
      if (reduced) s.snap()
      else s.step(dt)
      if (!s.settled) moving = true
      const o = objects[m]
      const v = Math.max(0, s.value)
      o.visible = v > 0.01
      o.scale.setScalar(0.6 + 0.4 * v)
      o.position.y = (1 - v) * -1.6 + Math.sin(t * 0.7) * 0.12
      o.rotation.y = (1 - v) * 1.2 + Math.sin(t * 0.25) * 0.35 + lookX.value
      o.rotation.x = lookY.value
      o.traverse((c) => {
        const mat = (c as THREE.Mesh).material as THREE.Material | undefined
        if (mat) {
          mat.transparent = v < 0.999
          mat.opacity = v
        }
      })
    }
    lookX.step(dt)
    lookY.step(dt)
    hand.update(dt, t, reduced)
    astro.animate(t)
    return moving || !lookX.settled || !lookY.settled
  })

  return {
    setMode: (m: Mode) => {
      current = m
      stage.invalidate(4)
    },
    setPointer: (x: number, y: number) => {
      if (reduced) return
      lookX.target = x * 0.35
      lookY.target = y * 0.15
      stage.invalidate(2)
    },
    setPaused: (p: boolean) => stage.setPaused(p || reduced),
    dispose: () => stage.dispose(),
  }
}
