// Shared orbit geometry. Used by the 3D scene, the no-WebGL fallback and the
// layout test script, so all three always agree on where a node sits.
// Keep this file free of imports so Node can run it directly.

/** Size of the arched medallion, in scene units. */
export const MEDALLION = {
  width: 1.78,
  height: 2.52,
  depth: 0.24,
}

/** Camera used by the scene and by `project()`. */
export const CAMERA = {
  z: 10.5,
  fov: 35, // vertical field of view in degrees
}

/** The three rings. Tilt and roll are in degrees. Tuned by search so that, at
 * every point of the orbit, a node in front of the medallion never lands on
 * the photo and no two visible nodes overlap. Re-run `npm run test:orbit`
 * after changing anything here. */
export const RINGS = [
  { radius: 1.84, tilt: -78, roll: -4 },
  { radius: 2.38, tilt: -81, roll: 43 },
  { radius: 2.68, tilt: -65, roll: 42 },
] as const

/** Node size and the clearances the layout test enforces, in CSS px. */
export const NODE = {
  size: 44, // tap target, never smaller
  hidePad: 22, // a node behind the medallion this close to it is hidden
  facePad: 26, // a node in front must stay this far off the photo
  minGap: 46, // centre-to-centre distance between two visible nodes
}

export type Vec3 = { x: number; y: number; z: number }

const rad = (d: number) => (d * Math.PI) / 180

/** Position of a node on ring `ring` (1-3) at `angleDeg` around that ring. */
export function nodePosition(ring: number, angleDeg: number): Vec3 {
  const r = RINGS[Math.max(0, Math.min(RINGS.length - 1, ring - 1))]
  const a = rad(angleDeg)
  // Flat ring in the XZ plane; 90 degrees is the point nearest the camera.
  let x = r.radius * Math.cos(a)
  let y = 0
  let z = r.radius * Math.sin(a)
  // Tilt about X: positive tilt drops the front of the ring.
  const t = rad(r.tilt)
  const y1 = y * Math.cos(t) - z * Math.sin(t)
  const z1 = y * Math.sin(t) + z * Math.cos(t)
  y = y1
  z = z1
  // Roll about Z.
  const ro = rad(r.roll)
  const x2 = x * Math.cos(ro) - y * Math.sin(ro)
  const y2 = x * Math.sin(ro) + y * Math.cos(ro)
  return { x: x2, y: y2, z }
}

/** Pinhole projection matching the scene camera, for a square view of `size` px. */
export function project(p: Vec3, size: number) {
  const f = size / 2 / Math.tan(rad(CAMERA.fov) / 2)
  const d = CAMERA.z - p.z
  return {
    x: size / 2 + (f * p.x) / d,
    y: size / 2 - (f * p.y) / d,
    scale: CAMERA.z / d, // 1 at the medallion's plane, >1 nearer the camera
  }
}

export type Rect = { left: number; top: number; right: number; bottom: number }

/** Screen rectangle covered by the medallion in a square view of `size` px. */
export function medallionRect(size: number, pad = 0): Rect {
  const hw = MEDALLION.width / 2
  const hh = MEDALLION.height / 2
  const z = MEDALLION.depth / 2
  const tl = project({ x: -hw, y: hh, z }, size)
  const br = project({ x: hw, y: -hh, z }, size)
  return { left: tl.x - pad, top: tl.y - pad, right: br.x + pad, bottom: br.y + pad }
}

/** True when a screen point falls on an arch-shaped outline (with padding). */
export function insideArch(px: number, py: number, rect: Rect, pad = 0) {
  const r = { left: rect.left - pad, top: rect.top - pad, right: rect.right + pad, bottom: rect.bottom + pad }
  if (px < r.left || px > r.right || py < r.top || py > r.bottom) return false
  // The top is a semicircle: check the corners against it.
  const cx = (r.left + r.right) / 2
  const radius = (r.right - r.left) / 2
  const archCenterY = r.top + radius
  if (py < archCenterY) return Math.hypot(px - cx, py - archCenterY) <= radius
  return true
}

/** True when a screen point falls on the medallion in a square view of `size` px. */
export function insideMedallion(px: number, py: number, size: number, pad = 0) {
  return insideArch(px, py, medallionRect(size), pad)
}
