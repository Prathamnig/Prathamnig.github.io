// Shared maths for the hero orbit. Both the 3D scene and the still version
// (used before WebGL loads, and when it can't) place things with these
// functions, so the two always line up.
//
// World units: the portrait stands on the plane z = 0, the camera sits on
// the +z axis looking at the origin. w and h are the stage size in pixels.

export const FOV = 30 // camera's vertical field of view, degrees
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180)

/** The portrait plane: height in world units and the image's aspect. */
export const PORTRAIT = { height: 4.6, aspect: 344 / 640 }

/** The face inside the portrait, as fractions of the image (for the test). */
export const FACE = { left: 0.15, right: 0.86, top: 0.3, bottom: 0.65 }

/** Half a link's size in pixels, plus a little room. */
const NODE_PX = 27

// The rings circle the neck and shoulders, so their front halves pass under
// the chin and never cross the face. npm run test:orbit checks this.
// r: radius. tilt: how far the front dips toward the viewer, degrees.
// roll: sideways lean, degrees. speed: turn rate (negative turns the other way).
// cy: height of the ring's centre.
export const RINGS = [
  { r: 1.5, tilt: 22, roll: -8, speed: 1, cy: -0.8 },
  { r: 1.95, tilt: 20, roll: 10, speed: -0.75, cy: -0.85 },
  { r: 2.4, tilt: 17, roll: -4, speed: 0.55, cy: -0.9 },
] as const

/** Degrees turned per second while the orbit runs. */
export const SPEED = 7

export type Vec3 = [number, number, number]

/** Half the visible world height at z = 0, chosen so the portrait and the
 * widest ring (plus a link's size in pixels) both fit the stage. */
export function halfHeight(w: number, h: number): number {
  const m = (2 * NODE_PX) / Math.max(h, 1)
  return Math.max(2.5 / (1 - m), 2.9 / Math.max(w / h - m, 0.2))
}

/** Camera distance for that half height. */
export function cameraDistance(w: number, h: number): number {
  return halfHeight(w, h) / TAN
}

/** World units to pixels at z = 0. */
function pxPerUnit(w: number, h: number) {
  return h / 2 / halfHeight(w, h)
}

/** Centre height of the portrait: its foot near the bottom of the stage,
 * lifted a little on small stages so the rings have room under it. */
export function portraitCenterY(w: number, h: number): number {
  return -halfHeight(w, h) + PORTRAIT.height / 2 + (2 * NODE_PX) / pxPerUnit(w, h)
}

/** A point on ring `ring` (0, 1, 2) at `deg` degrees. 90 deg is the front. */
export function ringPoint(ring: number, deg: number, w: number, h: number): Vec3 {
  const R = RINGS[ring]
  const a = (deg * Math.PI) / 180
  const t = (R.tilt * Math.PI) / 180
  const q = (R.roll * Math.PI) / 180
  // Flat circle in the XZ plane, front tipped down toward the viewer.
  const x = R.r * Math.cos(a)
  const z0 = R.r * Math.sin(a)
  const y = -z0 * Math.sin(t)
  const z = z0 * Math.cos(t)
  // Lean sideways.
  const x2 = x * Math.cos(q) - y * Math.sin(q)
  const y2 = x * Math.sin(q) + y * Math.cos(q)
  // Hang from the portrait, a little lower when links are big next to it.
  const base = portraitCenterY(w, h) + 0.65 - (1.8 * NODE_PX) / pxPerUnit(w, h)
  return [x2, y2 + R.cy + base, z]
}

/** Turns the whole scene a little (pointer tilt): ry about Y, then rx about X. */
export function tiltPoint(p: Vec3, rx: number, ry: number): Vec3 {
  const [x, y, z] = p
  const x1 = x * Math.cos(ry) + z * Math.sin(ry)
  const z1 = -x * Math.sin(ry) + z * Math.cos(ry)
  const y2 = y * Math.cos(rx) - z1 * Math.sin(rx)
  const z2 = y * Math.sin(rx) + z1 * Math.cos(rx)
  return [x1, y2, z2]
}

/** Projects a world point to stage pixels (origin top-left).
 * scale: how much bigger than at z = 0. */
export function project(p: Vec3, w: number, h: number) {
  const D = cameraDistance(w, h)
  const ppu = pxPerUnit(w, h)
  const s = D / (D - p[2])
  return { x: w / 2 + p[0] * ppu * s, y: h / 2 - p[1] * ppu * s, scale: s, z: p[2] }
}

/** The portrait's rectangle in stage pixels. */
export function portraitRect(w: number, h: number) {
  const ppu = pxPerUnit(w, h)
  const ph = PORTRAIT.height * ppu
  const pw = ph * PORTRAIT.aspect
  const cy = h / 2 - portraitCenterY(w, h) * ppu
  return { left: w / 2 - pw / 2, top: cy - ph / 2, width: pw, height: ph }
}

/** Where a node is on its ring, in degrees, for a given orbit phase. */
export function nodeAngle(ring: number, startAngle: number, phase: number): number {
  return startAngle + phase * RINGS[ring].speed
}

/** The orbit phase (closest to `from`) that puts a node at the front. */
export function phaseToFront(ring: number, startAngle: number, from: number): number {
  const sp = RINGS[ring].speed
  const period = 360 / Math.abs(sp)
  const base = (90 - startAngle) / sp
  const k = Math.round((from - base) / period)
  return base + k * period
}
