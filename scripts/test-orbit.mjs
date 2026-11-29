// Checks the orbit layout at every point of a full turn:
//  - a node in front of the medallion never lands on the photo
//  - two visible nodes never overlap (so both can be tapped)
//  - no node is clipped by the edge of the stage
//  - at rest, every one of the seven links is visible
// Run: npm run test:orbit

import { links } from '../src/content/links.ts'
import { NODE, insideMedallion, nodePosition, project } from '../src/components/orbit/orbitMath.ts'
import { allVisiblePhase, placeNodes, squareFrame } from '../src/components/orbit/orbitLayout.ts'

const nodes = links.map((l) => ({ ring: l.ring, startAngle: l.startAngle }))
// 328px is the stage on a 360px-wide phone; 720px is the largest desktop stage.
const sizes = [328, 360, 448, 560, 720]
const problems = []

for (const size of sizes) {
  let minGap = Infinity
  for (let phase = 0; phase < 360; phase += 0.5) {
    const placed = placeNodes(nodes, phase, squareFrame(size))
    const visible = []
    placed.forEach((p, i) => {
      if (p.hidden) return
      const pos = nodePosition(nodes[i].ring, nodes[i].startAngle + phase)
      if (pos.z >= 0 && insideMedallion(p.x, p.y, size, NODE.facePad)) {
        problems.push(`${size}px, ${phase} deg: ${links[i].name} sits on the photo`)
      }
      const r = NODE.size / 2
      if (p.x < r || p.y < r || p.x > size - r || p.y > size - r) {
        problems.push(`${size}px, ${phase} deg: ${links[i].name} is clipped by the stage edge`)
      }
      visible.push({ ...p, name: links[i].name })
    })
    for (let a = 0; a < visible.length; a++) {
      for (let b = a + 1; b < visible.length; b++) {
        const d = Math.hypot(visible[a].x - visible[b].x, visible[a].y - visible[b].y)
        minGap = Math.min(minGap, d)
        if (d < NODE.minGap) {
          problems.push(`${size}px, ${phase} deg: ${visible[a].name} and ${visible[b].name} overlap (${d.toFixed(0)}px apart)`)
        }
      }
    }
  }
  const rest = allVisiblePhase(nodes, size, 0)
  const restHidden = placeNodes(nodes, rest, squareFrame(size)).filter((p) => p.hidden).length
  if (restHidden) problems.push(`${size}px: ${restHidden} link(s) hidden at the resting position`)
  console.log(`${size}px stage: closest two visible links ${minGap.toFixed(0)}px apart (need ${NODE.minGap}), resting at ${rest} deg`)
}

// The projected stage must match the camera the 3D scene uses.
const check = project({ x: 0, y: 0, z: 0 }, 400)
if (Math.abs(check.x - 200) > 0.001 || Math.abs(check.y - 200) > 0.001) problems.push('projection is off-centre')

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`)
  for (const p of problems.slice(0, 40)) console.log(' - ' + p)
  process.exit(1)
}
console.log('\nOrbit layout OK: no link covers the photo, overlaps another or gets clipped.')
