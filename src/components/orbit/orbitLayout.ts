// The .ts extensions let Node run this file directly in the layout test.
import { NODE, insideArch, medallionRect, nodePosition, project, type Rect, type Vec3 } from './orbitMath.ts'

export type OrbitNode = { ring: number; startAngle: number }

/** How the orbit maps onto the screen right now: a projection, where the
 * medallion is, and how far labels may reach before leaving the screen.
 * The still version uses a square view; the 3D scene uses its real camera. */
export type Frame = {
  project: (p: Vec3) => { x: number; y: number; scale: number }
  medallion: Rect
  center: { x: number; y: number }
  bounds: { minX: number; maxX: number }
}

export type NodePlacement = {
  x: number
  y: number
  z: number
  scale: number
  hidden: boolean
}

/** The still version's frame: a square view of `size` px. */
export function squareFrame(size: number, room = { left: 0, right: 0 }): Frame {
  return {
    project: (p) => project(p, size),
    medallion: medallionRect(size),
    center: { x: size / 2, y: size / 2 },
    bounds: { minX: -room.left, maxX: size + room.right },
  }
}

/** Where every node sits for a given orbit phase. */
export function placeNodes(nodes: OrbitNode[], phase: number, frame: Frame): NodePlacement[] {
  return nodes.map((n) => {
    const p = nodePosition(n.ring, n.startAngle + phase)
    const s = frame.project(p)
    // Behind the medallion and over its outline: hidden, and not clickable.
    const hidden = p.z < 0 && insideArch(s.x, s.y, frame.medallion, NODE.hidePad)
    return { x: s.x, y: s.y, z: p.z, scale: s.scale, hidden }
  })
}

/** Phase that puts a node at the front of its ring, where it is always visible. */
export function frontPhase(node: OrbitNode): number {
  return 90 - node.startAngle
}

/** First phase (searching from `from`) where every node is visible in a
 * square view. Used for the resting layout, so the still version and the
 * first 3D frame show all links. */
export function allVisiblePhase(nodes: OrbitNode[], size: number, from = 0): number {
  const frame = squareFrame(size)
  for (let i = 0; i < 360; i++) {
    const phase = from + i
    if (placeNodes(nodes, phase, frame).every((p) => !p.hidden)) return phase
  }
  return from
}

/** Shortest signed angle from a to b, in degrees. */
export function angleDelta(a: number, b: number): number {
  return ((((b - a) % 360) + 540) % 360) - 180
}

/** Writes placements straight to the link elements (no React re-render). */
export function applyPlacements(
  els: (HTMLElement | null)[],
  placements: NodePlacement[],
  active: number,
  frame: Frame,
) {
  placements.forEach((p, i) => {
    const el = els[i]
    if (!el) return
    const half = NODE.size / 2
    el.style.transform = `translate3d(${(p.x - half).toFixed(1)}px, ${(p.y - half).toFixed(1)}px, 0)`
    el.style.setProperty('--depth', Math.max(0.82, Math.min(1.12, p.scale)).toFixed(3))
    el.style.zIndex = i === active ? '30' : p.z >= 0 ? '20' : '10'
    el.dataset.hidden = p.hidden && i !== active ? 'true' : 'false'
    el.dataset.back = p.z < 0 ? 'true' : 'false'
    // Labels open away from the medallion so they cover as little of the photo
    // as possible, and never past the edge of the screen.
    const [side, align] = labelSide(p, frame)
    el.dataset.side = side
    el.dataset.align = align
  })
}

const LABEL_WIDTH = 180 // widest label ("YouTube @prathamanand4362") plus a margin

function labelSide(p: NodePlacement, frame: Frame): [string, string] {
  const half = NODE.size / 2
  const spaceRight = frame.bounds.maxX - p.x - half
  const spaceLeft = p.x - half - frame.bounds.minX
  const onRight = p.x >= frame.center.x
  if (onRight && spaceRight >= LABEL_WIDTH) return ['right', 'center']
  if (!onRight && spaceLeft >= LABEL_WIDTH) return ['left', 'center']
  // Above or below, lined up with the node's outer edge so it stays on screen.
  const vertical = p.y < frame.center.y ? 'top' : 'bottom'
  return [vertical, onRight ? 'end' : 'start']
}
