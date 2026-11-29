// Confirms the seven social links in src/content/links.ts match the list in
// your brief (reference/brief.json) exactly: name, handle, URL, colour, ring
// and start angle. The brief is private, so this only runs on your computer.
// Run: npm run verify:links

import { existsSync, readFileSync } from 'node:fs'
import { links } from '../src/content/links.ts'

const briefPath = new URL('../reference/brief.json', import.meta.url)
if (!existsSync(briefPath)) {
  console.log('reference/brief.json not found, so there is nothing to compare against. Skipped.')
  process.exit(0)
}

const brief = JSON.parse(readFileSync(briefPath, 'utf8')).social_links
const problems = []

if (links.length !== brief.length) {
  problems.push(`The site has ${links.length} links, the brief has ${brief.length}.`)
}

brief.forEach((want, i) => {
  const got = links[i]
  if (!got) return problems.push(`Missing link ${i + 1}: ${want.name}`)
  const pairs = [
    ['name', got.name, want.name],
    ['handle', got.handle, want.handle],
    ['url', got.url, want.url],
    ['color', got.color.toLowerCase(), want.color.toLowerCase()],
    ['ring', got.ring, want.ring],
    ['start angle', got.startAngle, want.start_angle],
  ]
  for (const [field, a, b] of pairs) {
    if (a !== b) problems.push(`${want.name}: ${field} is "${a}", the brief says "${b}"`)
  }
})

// The same links must also be on the built page, in the orbit and the contact list.
const built = new URL('../dist/index.html', import.meta.url)
if (existsSync(built)) {
  const html = readFileSync(built, 'utf8')
  for (const l of links) {
    if (!html.includes(`href="${l.url}"`)) problems.push(`${l.name} is missing from dist/index.html (no-JS fallback)`)
  }
}

if (problems.length) {
  console.log('Links do not match the brief:')
  for (const p of problems) console.log(' - ' + p)
  process.exit(1)
}
console.log(`All ${links.length} links match the brief exactly.`)
for (const l of links) console.log(` - ${l.name.padEnd(10)} ${l.handle.padEnd(22)} ${l.url}`)
