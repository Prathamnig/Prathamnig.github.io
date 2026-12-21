// Screenshots of every chapter of the page at the sizes the site is checked
// at, plus a report of sideways overflow, console errors and the hero's frame
// rate. Needs the dev or preview server running.
// Run: npm run shots            (uses http://localhost:5173)
//      npm run shots -- <url>   (any other address)
//      npm run shots -- <url> 1440x900,390x844   (only these sizes)

import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const url = (process.argv[2] || 'http://localhost:5173/').replace(/#.*$/, '')
const only = process.argv[3]?.split(',').map((s) => s.split('x').map(Number))
const outDir = new URL('../test-results/shots/', import.meta.url)
mkdirSync(outDir, { recursive: true })

const sizes = only ?? [
  [360, 800],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
]
const chapters = ['games', 'index', 'craft', 'experience', 'about', 'contact']

// Use the real graphics chip, like a visitor's browser.
const gpu =
  process.platform === 'win32'
    ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
    : ['--enable-gpu', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ args: gpu })
const report = []
const shot = (page, name) => page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, outDir)) })

const fps = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0
        const t0 = performance.now()
        const f = () => {
          n++
          if (performance.now() - t0 < 2000) requestAnimationFrame(f)
          else resolve(Math.round(n / 2))
        }
        requestAnimationFrame(f)
      }),
  )

for (const [w, h] of sizes) {
  const touch = w < 900
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    hasTouch: touch,
    isMobile: touch && w < h,
    deviceScaleFactor: 1,
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const name = `${w}x${h}`

  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  await shot(page, `${name}-0-first-paint`)
  const ready = await page
    .waitForSelector('#top[data-phase="ready"]', { timeout: 15000 })
    .then(() => true)
    .catch(() => false)
  await page.waitForTimeout(3200)
  await shot(page, `${name}-1-hero`)
  const heroFps = ready ? await fps(page) : null

  // Halfway through the hero: the planet coming apart.
  await page.evaluate(() => scrollTo(0, innerHeight * 0.55))
  await page.waitForTimeout(1200)
  await shot(page, `${name}-2-apart`)

  for (const [i, id] of chapters.entries()) {
    await page.evaluate((id) => document.getElementById(id)?.scrollIntoView(), id)
    await page.waitForTimeout(1600)
    await shot(page, `${name}-${i + 3}-${id}`)
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  report.push({ size: name, planet: ready ? 'ready' : 'not loaded', heroFps, overflowPx: overflow, errors: errors.length })
  if (errors.length) console.log(name, errors)
  await ctx.close()
}
await browser.close()
console.table(report)
if (report.some((r) => r.overflowPx > 0 || r.errors)) process.exit(1)
