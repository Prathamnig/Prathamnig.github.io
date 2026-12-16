import * as THREE from 'three'
import { createHand, snapHand, type FingerId, type Gesture } from './hand'
import { createStage } from './stage'

/** The dynamic hand's scene: the glove, a soft floor shadow, and pointer
 * picking on the fingers (tap a finger to open its section). */
export function mountHandScene(
  canvas: HTMLCanvasElement,
  opts: { gesture: Gesture; active: FingerId; reduced: boolean; onFinger: (f: FingerId) => void; onContextLost: () => void },
) {
  const stage = createStage(canvas, { fov: 30, fog: null, onContextLost: opts.onContextLost })
  stage.camera.position.set(0, 0.6, 15)
  stage.camera.lookAt(0, 0.4, 0)

  const hand = createHand()
  hand.root.position.y = -0.2
  hand.setGesture(opts.gesture)
  hand.setActive(opts.active)
  stage.scene.add(hand.root)
  if (opts.reduced) snapHand(hand)

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 48),
    new THREE.MeshBasicMaterial({ color: '#232b30', transparent: true, opacity: 0.18, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, -3.2, 0)
  shadow.scale.set(1, 0.45, 1)
  stage.scene.add(shadow)

  let reduced = opts.reduced
  let still = opts.reduced
  stage.onFrame((dt, t) => hand.update(dt, t, still))

  // Pointer: lean toward it anywhere on the page; tap a finger to open it.
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    hand.setPointer(
      THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.5, 1.5),
      THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.5, 1.5),
    )
    stage.invalidate(2)
  }
  const onUp = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, stage.camera)
    const hit = ray.intersectObjects(hand.hitTargets, false)[0]
    const f = hit?.object.userData.finger as FingerId | undefined
    if (f) opts.onFinger(f)
  }
  const onHover = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, stage.camera)
    canvas.style.cursor = ray.intersectObjects(hand.hitTargets, false).length ? 'pointer' : 'default'
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointermove', onHover)

  return {
    setGesture: (g: Gesture, f: FingerId) => {
      hand.setGesture(g)
      hand.setActive(f)
      if (reduced) snapHand(hand)
      stage.invalidate(4)
    },
    setPaused: (p: boolean, r: boolean) => {
      reduced = r
      still = p || r
      stage.setPaused(still)
    },
    dispose: () => {
      window.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointermove', onHover)
      stage.dispose()
    },
  }
}
