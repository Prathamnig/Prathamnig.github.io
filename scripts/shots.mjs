// Screenshots of the loading screen, the view picker and all four views at
// the sizes the site is checked at, and a report of horizontal overflow and
// console errors. Needs the dev or preview server running.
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
const views = ['picker', 'gallery', 'hand', 'space', 'classic']

// Use the real graphics chip, like a visitor's browser.
const gpu =
  process.platform === 'win32'
    ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
    : ['--enable-gpu', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ args: gpu })
const report = []
const shot = (page, name) => page.screenshot({ path: fileURLToPath(new URL(`${name}.png`, outDir)) })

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

  // First visit: the loading screen, part-way and finished.
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(450)
  await shot(page, `${name}-0-loader`)

  for (const v of views) {
    await page.goto(`${url}#/${v}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(v === 'space' ? 2200 : 1400)
    await shot(page, `${name}-${v}`)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    report.push({ size: name, view: v, overflowPx: overflow, errors: errors.length })
  }
  await ctx.close()
}
await browser.close()
console.table(report)
const errs = new Set()
for (const r of report) if (r.errors) errs.add(r.size)
if (errs.size) console.log('Console errors were logged at:', [...errs].join(', '))
if (report.some((r) => r.overflowPx > 0 || r.errors)) process.exit(1)
