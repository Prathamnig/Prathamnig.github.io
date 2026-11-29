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

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Bricolage Grotesque'; src: url('${file('public/fonts/bricolage-grotesque.woff2')}') format('woff2'); font-weight: 200 800; }
@font-face { font-family: 'Figtree'; src: url('${file('public/fonts/figtree.woff2')}') format('woff2'); font-weight: 300 900; }
html, body { margin: 0; width: 1200px; height: 630px; background: #ecebe7; color: #141414; overflow: hidden; }
.wrap { position: relative; width: 1200px; height: 630px; }
h1 { position: absolute; left: 0; right: 0; top: 70px; margin: 0; text-align: center; font: 800 150px/0.84 'Bricolage Grotesque'; letter-spacing: -0.05em; text-transform: uppercase; }
h1 span { display: block; background: linear-gradient(#141414 8%, #8a8986 52%, rgb(20 20 20 / .08) 96%); -webkit-background-clip: text; color: transparent; }
img { position: absolute; left: 50%; bottom: -10px; width: 250px; transform: translateX(-50%); filter: grayscale(1) contrast(1.12);
  -webkit-mask-image: radial-gradient(60% 70% at 50% 36%, #000 72%, transparent 100%), linear-gradient(to top, transparent 8%, #000 50%), linear-gradient(to right, transparent, #000 14%, #000 86%, transparent);
  -webkit-mask-composite: source-in; mask-composite: intersect; }
p { position: absolute; margin: 0; font: 600 18px/1.4 'Figtree'; letter-spacing: .04em; text-transform: uppercase; color: #3a3a3a; }
.l { left: 48px; bottom: 44px; } .r { right: 48px; bottom: 44px; text-align: right; }
.logo { left: 48px; top: 32px; font: 700 22px 'Bricolage Grotesque'; letter-spacing: .02em; }
</style></head><body><div class="wrap">
<p class="logo">${esc(profile.logo)} &#9679;</p>
<h1>${esc(profile.hero.lineOne)}<span>${esc(profile.hero.lineTwo)}</span></h1>
<img src="${file(`public/${profile.photo.cutout}`)}" alt="">
<p class="l">${esc(profile.hero.cornerTop)}<br>${esc(profile.hero.cornerBottom)}</p>
<p class="r">${profile.hero.list.map(esc).join('<br>')}<br>${esc(robloxHandle)} on Roblox</p>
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
