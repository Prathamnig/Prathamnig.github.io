// Draws the marigold mark (the same golden-angle spiral as the site's logo)
// into public/favicon.svg and public/apple-touch-icon.png.
// Run: node scripts/favicon.mjs

import { writeFileSync } from 'node:fs'
import sharp from 'sharp'

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const N = 34
const colors = { deep: '#e07b00', mid: '#ffae1a', rim: '#ffc65a' }

let rects = ''
for (let i = 0; i < N; i++) {
  const t = (i + 0.5) / N
  const r = 12.6 * Math.sqrt(t)
  const a = i * GOLDEN
  const s = 3.3 * (0.6 + 0.7 * Math.sqrt(t))
  const band = t < 0.28 ? 'deep' : t < 0.74 ? 'mid' : 'rim'
  const x = 16 + r * Math.cos(a)
  const y = 16 + r * Math.sin(a)
  rects += `<rect x="${(-s / 2).toFixed(2)}" y="${(-s / 2).toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}" rx="${(s * 0.3).toFixed(2)}" fill="${colors[band]}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((a * 180) / Math.PI).toFixed(1)})"/>`
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><g id="flower">${rects}</g></svg>\n`
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg)

// Apple touch icon: the flower on porcelain, 180 x 180.
const touch = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="180" height="180"><rect width="32" height="32" fill="#e8ecec"/><g transform="translate(16 16) scale(0.78) translate(-16 -16)">${rects}</g></svg>`
await sharp(Buffer.from(touch)).png().toFile(new URL('../public/apple-touch-icon.png', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'))
console.log('Saved public/favicon.svg and public/apple-touch-icon.png')
