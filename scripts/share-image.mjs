// Makes public/og.png, the 1200 x 630 picture chat apps and social sites show
// when someone shares the link. Re-run after changing your photo or name.
// Run: npm run share-image

import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { profile } from '../src/content/profile.ts'
import { links } from '../src/content/links.ts'

const root = new URL('../', import.meta.url)
const file = (p) => pathToFileURL(fileURLToPath(new URL(p, root))).href
const robloxHandle = links.find((l) => l.name === 'Roblox')?.handle ?? ''

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Bricolage Grotesque'; src: url('${file('public/fonts/bricolage-grotesque.woff2')}') format('woff2'); font-weight: 200 800; }
@font-face { font-family: 'Figtree'; src: url('${file('public/fonts/figtree.woff2')}') format('woff2'); font-weight: 300 900; }
html, body { margin: 0; width: 1200px; height: 630px; background: #e6e1d7; color: #1c1915; overflow: hidden; }
.wrap { position: relative; width: 1200px; height: 630px; }
h1 { position: absolute; left: 72px; top: 196px; margin: 0; font: 800 76px/0.98 'Bricolage Grotesque'; letter-spacing: -0.035em; }
h1 span { display: block; color: #776e62; }
p { position: absolute; left: 76px; bottom: 70px; margin: 0; font: 500 28px/1.3 'Figtree'; color: #3f3a33; }
svg { position: absolute; left: 704px; top: 55px; }
.arch { position: absolute; left: 856px; top: 162px; width: 216px; height: 306px; box-sizing: border-box; border: 11px solid #c6a04b; border-radius: 108px 108px 6px 6px; overflow: hidden; box-shadow: 0 0 0 1.5px #8c6c2a, 0 26px 40px -20px rgb(28 25 21 / .55); background: #1c1915; }
.arch img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style></head><body><div class="wrap">
<h1>${profile.hero.greeting.replace(/</g, '&lt;')}<span>Roblox developer.</span></h1>
<p>${robloxHandle} on Roblox</p>
<svg width="520" height="520" viewBox="0 0 520 520" fill="none" stroke="#8c6c2a" stroke-width="2">
  <ellipse cx="260" cy="260" rx="178" ry="196" transform="rotate(-6 260 260)" />
  <ellipse cx="260" cy="260" rx="222" ry="212" transform="rotate(40 260 260)" />
  <ellipse cx="260" cy="260" rx="240" ry="200" transform="rotate(38 260 260)" />
</svg>
<div class="arch"><img src="${file(`public/${profile.photo.src}`)}" alt=""></div>
</div></body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
// Load from a real file so the page may read the local font and photo files.
const tmp = new URL('test-results/og.html', root)
mkdirSync(new URL('test-results/', root), { recursive: true })
writeFileSync(tmp, html)
await page.goto(tmp.href, { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: fileURLToPath(new URL('public/og.png', root)) })
await browser.close()
console.log('Saved public/og.png (1200 x 630).')
