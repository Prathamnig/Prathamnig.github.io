// Clicks through the site like a visitor and reports what passed. Covers the
// loading screen, the view picker, remembering the chosen view, each view's
// main interaction, keyboard use, reduced motion and the no-WebGL fallback.
// Needs the dev or preview server running.
// Run: npm run test:ui            (uses http://localhost:5173)
//      npm run test:ui -- <url>

import { chromium } from '@playwright/test'

const url = (process.argv[2] || 'http://localhost:5173/').replace(/#.*$/, '')
const results = []
const check = (name, ok, detail = '') => results.push({ test: name, result: ok ? 'pass' : 'FAIL', detail })

const browser = await chromium.launch()

async function newPage(opts = {}, { seen = false, noWebgl = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts })
  if (seen) await ctx.addInitScript(() => localStorage.setItem('pratham.seen', '1'))
  if (noWebgl) {
    await ctx.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/.test(type) ? null : orig.call(this, type, ...rest)
      }
    })
  }
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return { ctx, page, errors }
}

// 1. First visit: loading screen, then the picker; a pick is remembered.
{
  const { ctx, page, errors } = await newPage()
  await page.goto(url)
  const loader = await page.getByRole('progressbar', { name: 'Loading the site' }).isVisible()
  check('Loading screen shows on first visit', loader)
  await page.getByRole('progressbar').waitFor({ state: 'detached', timeout: 10000 })
  const rows = await page.getByRole('list').first().getByRole('link').count()
  check('Picker lists four views', rows === 4, `${rows} links`)
  await page.getByRole('link', { name: /Zero gravity/ }).click()
  await page.waitForURL(/#\/space$/)
  await page.locator('canvas').waitFor()
  check('Picking a view opens it', true, page.url())
  await page.goto(url)
  await page.waitForTimeout(600)
  check('Loading screen is skipped on a return visit', !(await page.getByRole('progressbar').count()))
  check('Return visit opens the remembered view', page.url().endsWith('#/space'), page.url())
  check('No console errors (first visit)', errors.length === 0, errors.slice(0, 2).join(' | '))
  await ctx.close()
}

// 2. View switcher: open it from the pill, pick Classic.
{
  const { ctx, page } = await newPage({}, { seen: true })
  await page.goto(`${url}#/gallery`)
  await page.getByRole('button', { name: /View: Infinite gallery/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Switch view' })
  await dialog.waitFor()
  await dialog.getByRole('link', { name: /Classic/ }).click()
  await page.waitForURL(/#\/classic$/)
  check('Switcher changes the view', true)
  await ctx.close()
}

// 3. Gallery: drag moves the wall without opening a tile; click opens; Escape closes.
{
  const { ctx, page, errors } = await newPage({}, { seen: true })
  await page.goto(`${url}#/gallery`)
  await page.waitForTimeout(600)
  const strip = page.locator('[class*="strip"]').first()
  const before = await strip.evaluate((e) => e.style.transform)
  await page.mouse.move(640, 400)
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(640 - i * 30, 400 - i * 12)
  await page.mouse.up()
  await page.waitForTimeout(100)
  const after = await strip.evaluate((e) => e.style.transform)
  check('Gallery: dragging moves the wall', before !== after, `${before} -> ${after}`)
  check('Gallery: a drag does not open a tile', !(await page.getByRole('dialog').isVisible().catch(() => false)))
  const tile = page.locator('button[class*="projectTile"]:not([inert] *)').first()
  await tile.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await dialog.waitFor({ state: 'visible' })
  const play = await dialog
    .getByRole('link', { name: /Play on Roblox|Open the live site/ })
    .waitFor({ timeout: 3000 })
    .then(() => true)
    .catch(() => false)
  check('Gallery: Enter on a tile opens its details', play)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)
  const focusBack = await page.evaluate(() => document.activeElement?.className ?? '')
  check('Gallery: Escape closes and focus returns to the tile', /projectTile/.test(focusBack), focusBack)
  const copies = await page.locator('[class*="strip"][aria-hidden="true"]').count()
  check('Gallery: repeated copies are hidden from screen readers', copies > 0, `${copies} hidden copies`)
  check('Gallery: no console errors', errors.length === 0, errors.slice(0, 2).join(' | '))
  await ctx.close()
}

// 4. Hand: keyboard through the gesture tabs.
{
  const { ctx, page, errors } = await newPage({}, { seen: true })
  await page.goto(`${url}#/hand`)
  const selected = page.getByRole('tab', { selected: true })
  await selected.focus()
  const first = await selected.textContent()
  await page.keyboard.press('ArrowRight')
  const next = await page.getByRole('tab', { selected: true }).textContent()
  const panel = await page.getByRole('tabpanel').getByRole('heading', { level: 2 }).textContent()
  check('Hand: arrow keys move between sections', first !== next, `${first} -> ${next}`)
  check('Hand: the panel follows the tab', !!panel && panel.length > 0, panel ?? '')
  await page.keyboard.press('End')
  const last = await page.getByRole('tab', { selected: true }).textContent()
  check('Hand: End jumps to the last section', last === 'Contact', last ?? '')
  const gesture = await page.locator('[class*="gesture"]').textContent()
  check('Hand: the gesture name updates', gesture === 'Call me', gesture ?? '')
  check('Hand: no console errors', errors.length === 0, errors.slice(0, 2).join(' | '))
  await ctx.close()
}

// 5. Zero gravity: list opens a project; no WebGL shows the designed fallback.
{
  const { ctx, page, errors } = await newPage({}, { seen: true })
  await page.goto(`${url}#/space`)
  await page.locator('canvas').waitFor()
  await page.waitForTimeout(1200)
  await page.getByRole('region', { name: /In orbit/ }).getByRole('button').first().click()
  const dialog = page.getByRole('dialog')
  await dialog.waitFor({ state: 'visible' })
  check('Zero gravity: the project list opens details', (await dialog.getByRole('heading').count()) > 0)
  await page.keyboard.press('Escape')
  check('Zero gravity: no console errors', errors.length === 0, errors.slice(0, 2).join(' | '))
  await ctx.close()

  const nw = await newPage({}, { seen: true, noWebgl: true })
  await nw.page.goto(`${url}#/space`)
  await nw.page.waitForTimeout(800)
  const note = await nw.page.getByText("The 3D scene couldn't start").isVisible()
  const items = await nw.page.getByRole('region', { name: /In orbit/ }).getByRole('button').count()
  check('Zero gravity without WebGL: fallback note and full list', note && items > 0, `${items} projects listed`)
  await nw.ctx.close()
}

// 6. Reduced motion: motion starts paused.
{
  const { ctx, page } = await newPage({ reducedMotion: 'reduce' }, { seen: true })
  await page.goto(`${url}#/gallery`)
  const pressed = await page.getByRole('button', { name: 'Pause motion' }).getAttribute('aria-pressed')
  check('Reduced motion: motion starts paused', pressed === 'true')
  const a = await page.locator('[class*="strip"]').first().evaluate((e) => e.style.transform)
  await page.waitForTimeout(2600)
  const b = await page.locator('[class*="strip"]').first().evaluate((e) => e.style.transform)
  check('Reduced motion: the gallery does not drift', a === b)
  await ctx.close()
}

// 7. Classic: Discord copy, link safety, keyboard focus is visible.
{
  const { ctx, page, errors } = await newPage({ permissions: ['clipboard-read', 'clipboard-write'] }, { seen: true })
  await page.goto(`${url}#/classic`)
  await page.getByRole('button', { name: 'Copy Discord ID' }).click()
  const status = await page.getByRole('status').filter({ hasText: 'copied' }).textContent()
  check('Classic: Copy Discord ID confirms out loud', /copied/.test(status ?? ''), status ?? '')
  const unsafe = await page.$$eval('a[target="_blank"]', (as) => as.filter((a) => !/noopener/.test(a.rel)).length)
  check('External links open safely (noopener)', unsafe === 0, `${unsafe} unsafe`)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const ring = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement)
    return s.outlineStyle !== 'none' || s.boxShadow !== 'none'
  })
  check('Keyboard focus is visible', ring)
  const missingAlt = await page.$$eval('img', (imgs) => imgs.filter((i) => !i.hasAttribute('alt')).length)
  check('Every image has an alt attribute', missingAlt === 0, `${missingAlt} missing`)
  check('Classic: no console errors', errors.length === 0, errors.slice(0, 2).join(' | '))
  await ctx.close()
}

await browser.close()
console.table(results)
const failed = results.filter((r) => r.result !== 'pass')
console.log(failed.length ? `${failed.length} check(s) failed.` : `All ${results.length} checks passed.`)
process.exit(failed.length ? 1 : 0)
