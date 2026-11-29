// Takes screenshots of the site at the sizes the brief lists, at two points
// in the orbit, plus a full-page shot. Needs the dev or preview server running.
// Run: npm run shots            (uses http://localhost:5173)
//      npm run shots -- <url>   (any other address)

import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const url = process.argv[2] || 'http://localhost:5173/'
const outDir = new URL('../test-results/shots/', import.meta.url)
mkdirSync(outDir, { recursive: true })

const sizes = [
  [360, 800],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
]

// Use the real graphics chip, like a visitor's browser (headless Chromium
// otherwise draws in software, and the site then shows its still version).
const gpu = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ args: gpu })
const report = []
for (const [w, h] of sizes) {
  const touch = w < 900
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && w < h, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForFunction(() => document.querySelector('[data-live]')?.getAttribute('data-live') === 'true', null, { timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(800)
  const name = `${w}x${h}`
  await page.screenshot({ path: fileURLToPath(new URL(`${name}-a.png`, outDir)) })
  await page.waitForTimeout(6000)
  await page.screenshot({ path: fileURLToPath(new URL(`${name}-b.png`, outDir)) })
  await page.screenshot({ path: fileURLToPath(new URL(`${name}-full.png`, outDir)), fullPage: true })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const live = await page.evaluate(() => document.querySelector('[data-live]')?.getAttribute('data-live'))
  report.push({ size: name, horizontalOverflowPx: overflow, threeD: live === 'true', errors })
  await ctx.close()
}
await browser.close()
console.table(report.map((r) => ({ ...r, errors: r.errors.length })))
for (const r of report) for (const e of r.errors) console.log(`${r.size}: ${e}`)
if (report.some((r) => r.horizontalOverflowPx > 0 || r.errors.length)) process.exit(1)
