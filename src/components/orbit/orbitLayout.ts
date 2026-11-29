// The .ts extension lets Node run this file directly in the layout test.
import { NODE, insideMedallion, nodePosition, project } from './orbitMath.ts'

export type OrbitNode = { ring: number; startAngle: number }

export type NodePlacement = {
  x: number
  y: number
  z: number
  scale: number
  hidden: boolean
}

/** Where every node sits for a given orbit phase in a square view of `size` px. */
export function placeNodes(nodes: OrbitNode[], phase: number, size: number): NodePlacement[] {
  return nodes.map((n) => {
    const p = nodePosition(n.ring, n.startAngle + phase)
    const s = project(p, size)
    // Behind the medallion and over its outline: hidden, and not clickable.
    const hidden = p.z < 0 && insideMedallion(s.x, s.y, size, NODE.hidePad)
    return { x: s.x, y: s.y, z: p.z, scale: s.scale, hidden }
  })
}

/** Phase that puts node `index` at the front of its ring, where it is always visible. */
export function frontPhase(node: OrbitNode): number {
  return 90 - node.startAngle
}

/** First phase (searching from `from`) where every node is visible. Used for the
 * resting layout, so the static version and the first 3D frame show all links. */
export function allVisiblePhase(nodes: OrbitNode[], size: number, from = 0): number {
  for (let i = 0; i < 360; i++) {
    const phase = from + i
    if (placeNodes(nodes, phase, size).every((p) => !p.hidden)) return phase
  }
  return from
}

/** Shortest signed angle from a to b, in degrees. */
export function angleDelta(a: number, b: number): number {
  return ((((b - a) % 360) + 540) % 360) - 180
}

/** Free space beside the square stage, so labels can stay on screen. */
export type Room = { left: number; right: number }

/** Writes placements straight to the link elements (no React re-render). */
export function applyPlacements(
  els: (HTMLElement | null)[],
  placements: NodePlacement[],
  size: number,
  active: number,
  room: Room = { left: 0, right: 0 },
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
    const [side, align] = labelSide(p, size, room)
    el.dataset.side = side
    el.dataset.align = align
  })
}

const LABEL_WIDTH = 180 // widest label ("YouTube @prathamanand4362") plus a margin

function labelSide(p: NodePlacement, size: number, room: Room): [string, string] {
  const half = NODE.size / 2
  const spaceRight = size - p.x - half + room.right
  const spaceLeft = p.x - half + room.left
  const onRight = p.x >= size / 2
  if (onRight && spaceRight >= LABEL_WIDTH) return ['right', 'center']
  if (!onRight && spaceLeft >= LABEL_WIDTH) return ['left', 'center']
  // Above or below, lined up with the node's outer edge so it stays on screen.
  const vertical = p.y < size / 2 ? 'top' : 'bottom'
  return [vertical, onRight ? 'end' : 'start']
}
