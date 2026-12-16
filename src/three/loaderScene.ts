import { createHelix } from './objects'
import { createStage } from './stage'

export const HELIX_BLOCKS = 96

/** The loading screen's scene: the spiral winds up block by block. */
export function mountLoaderScene(canvas: HTMLCanvasElement, reduced: boolean) {
  const stage = createStage(canvas, { fov: 30, fog: null })
  const helix = createHelix(HELIX_BLOCKS)
  stage.scene.add(helix.group)
  stage.camera.position.set(0, 0.4, 14)
  let target = 0
  let leaving = 0
  stage.onResize((w, h) => {
    // Keep the spiral the same visual size on tall phones.
    stage.camera.position.z = w / h < 0.8 ? 25 : 14
  })
  stage.onFrame((dt, t) => {
    const now = performance.now() / 1000
    helix.show(target, now)
    helix.group.rotation.y = reduced ? 0.6 : t * 0.45 + leaving * 3
    helix.group.rotation.x = 0.18
    if (leaving > 0) {
      leaving = Math.min(1, leaving + dt * 1.8)
      helix.group.scale.setScalar(1 + leaving * 0.6)
    }
    return helix.update(now) || (leaving > 0 && leaving < 1)
  })
  return {
    show: (n: number) => (target = n),
    leave: () => (leaving = 0.001),
    dispose: () => stage.dispose(),
  }
}
