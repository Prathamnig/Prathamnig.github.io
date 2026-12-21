// Makes two pictures from the top of the running site (the planet hero):
//   public/og.png                  1200 x 630, shown when someone shares the link
//   public/projects/portfolio.webp 768 x 432, the "This website" project picture
// Re-run after changing your name, intro line or the hero's look.
// Needs the dev or preview server running.
// Run: npm run share-image            (uses http://localhost:5173)
//      npm run share-image -- <url>

import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const url = (process.argv[2] || 'http://localhost:5173/').replace(/#.*$/, '')
const pub = (p) => fileURLToPath(new URL(`../public/${p}`, import.meta.url))
mkdirSync(pub('projects'), { recursive: true })

const gpu =
  process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ args: gpu })

async function capture(width, height) {
  // Reduced motion: the planet appears already assembled and text is still.
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForSelector('#top[data-phase="ready"]', { timeout: 20000 }).catch(() => {})
  await page.waitForTimeout(1400)
  const png = await page.screenshot()
  await ctx.close()
  return png
}

const og = await capture(1200, 630)
await sharp(og).resize(1200, 630).png({ compressionLevel: 9 }).toFile(pub('og.png'))

const preview = await capture(1280, 720)
await sharp(preview).resize(768, 432).webp({ quality: 82 }).toFile(pub('projects/portfolio.webp'))

await browser.close()
console.log('Saved public/og.png and public/projects/portfolio.webp.')
