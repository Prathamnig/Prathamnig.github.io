// Checks the hero orbit at every point of a full turn, for several stage shapes:
//  - a link in front of the photo never lands on the face
//  - no link is cut off by the edge of the stage
// Run: npm run test:orbit

import { links } from '../src/content/links.ts'
import { FACE, PORTRAIT, RINGS, nodeAngle, portraitRect, project, ringPoint } from '../src/components/orbit/orbitMath.ts'

const NODE = 46 // px, the link's size at its largest
// Stage sizes: 360 and 390 phones, landscape phone, tablet, laptop, desktop.
const stages = [
  [360, 342],
  [390, 370],
  [600, 540],
  [480, 296],
  [844, 330],
  [768, 540],
  [768, 676],
  [1110, 684],
  [1328, 820],
]
const problems = []

for (const [w, h] of stages) {
  const face = portraitRect(w, h)
  const fx0 = face.left + face.width * FACE.left
  const fx1 = face.left + face.width * FACE.right
  const fy0 = face.top + face.height * FACE.top
  const fy1 = face.top + face.height * FACE.bottom
  for (let phase = 0; phase < 1440; phase += 1) {
    links.forEach((l) => {
      const ring = l.ring - 1
      const p = project(ringPoint(ring, nodeAngle(ring, l.startAngle, phase), w, h), w, h)
      const r = (NODE / 2) * 1.1
      if (p.z >= 0 && p.x + r > fx0 && p.x - r < fx1 && p.y + r > fy0 && p.y - r < fy1) {
        problems.push(`${w}x${h}, phase ${phase}: ${l.name} covers the face`)
      }
      if (p.y + r > h + 2 || p.y - r < -2 || p.x - r < -2 || p.x + r > w + 2) {
        problems.push(`${w}x${h}, phase ${phase}: ${l.name} is cut off by the stage edge`)
      }
    })
  }
}

void PORTRAIT
void RINGS
if (problems.length) {
  const unique = [...new Set(problems.map((p) => p.replace(/, phase \d+/, '')))]
  console.log(`${problems.length} problem frames. Kinds:`)
  for (const u of unique.slice(0, 30)) console.log(' - ' + u)
  process.exit(1)
}
console.log(`Orbit OK at ${stages.length} stage sizes, every degree of the turn.`)
