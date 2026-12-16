import { Spring } from '../lib/spring'
import { createFlower } from './objects'
import { createStage } from './stage'

/** The classic page's emblem: a foil marigold of rounded parts on the
 * golden-angle spiral, turning slowly and leaning toward the pointer. */
export function mountEmblem(canvas: HTMLCanvasElement, reduced: boolean) {
  const stage = createStage(canvas, { fov: 30, fog: null })
  stage.camera.position.set(0, 0, 9)
  const flower = createFlower(90)
  flower.scale.setScalar(1.45)
  stage.scene.add(flower)
  const tiltX = new Spring(0, 60, 13)
  const tiltY = new Spring(0, 60, 13)
  let still = reduced

  const onMove = (e: PointerEvent) => {
    if (still) return
    tiltY.target = ((e.clientX / innerWidth) * 2 - 1) * 0.5
    tiltX.target = ((e.clientY / innerHeight) * 2 - 1) * 0.35
    stage.invalidate(2)
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  stage.onFrame((dt, t) => {
    tiltX.step(dt)
    tiltY.step(dt)
    flower.rotation.set(0.25 + tiltX.value, -0.35 + tiltY.value, t * 0.18)
    return !tiltX.settled || !tiltY.settled
  })

  return {
    setPaused: (p: boolean) => {
      still = p || reduced
      stage.setPaused(still)
    },
    dispose: () => {
      window.removeEventListener('pointermove', onMove)
      stage.dispose()
    },
  }
}

