// Uses the site like a visitor and reports what passed: the 3D planet, all
// ten interactions (toggle squash, hold to confirm, magnetic button, tab pill
// glide, skeleton handoff, button to progress, origin-aware menu, search
// expand, velocity tilt, liquid heart), the project sheet, keyboard paths,
// sound, reduced motion, phones and the no-WebGL fallback.
// Needs the dev or preview server running.
// Run: npm run test:ui            (uses http://localhost:5173)
//      npm run test:ui -- <url>

import { chromium } from '@playwright/test'

const url = (process.argv[2] || 'http://localhost:5173/').replace(/#.*$/, '')
const results = []
const check = (name, ok, detail = '') => results.push({ test: name, result: ok ? 'pass' : 'FAIL', detail: String(detail).slice(0, 90) })

const gpu =
  process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ args: gpu })

async function newPage(opts = {}, { noWebgl = false, saveData = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'], ...opts })
  // Count every Web Audio tone the site starts, so sound can be checked.
  await ctx.addInitScript(() => {
    window.__tones = 0
    const AC = window.AudioContext
    if (AC) {
      const orig = AC.prototype.createOscillator
      AC.prototype.createOscillator = function () {
        window.__tones++
        return orig.call(this)
      }
    }
  })
  if (noWebgl) {
    await ctx.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/.test(type) ? null : orig.call(this, type, ...rest)
      }
    })
  }
  if (saveData) {
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
  }
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return { ctx, page, errors }
}

const attr = (page, sel, name) => page.locator(sel).first().getAttribute(name)

// ---------------------------------------------------------------- desktop
{
  const { ctx, page, errors } = await newPage()
  await page.goto(url, { waitUntil: 'networkidle' })

  // 3D planet loads by itself and hands over from its line drawing.
  const ready = await page.waitForSelector('#top[data-phase="ready"]', { timeout: 20000 }).then(() => true).catch(() => false)
  check('3D planet loads after first paint', ready)
  check('Planet canvas fades in (skeleton handoff)', (await attr(page, '#top canvas', 'data-ready')) === 'true')

  // Matrix-style decode settles into the real text.
  await page.waitForTimeout(2200)
  const lede = await page.locator('#top p[class*="lede"] [data-c]').evaluateAll((els) => els.filter((e) => e.dataset.s).length)
  check('Decoded hero text has settled', lede === 0, `${lede} letters still scrambled`)

  // Toggle squash: the sound switch flips, squashes and plays a tone.
  const sound = page.locator('header [role="switch"]').first()
  await sound.click()
  await page.waitForTimeout(120)
  const flip = await sound.getAttribute('data-flip')
  const anim = await sound.locator('span[class*="knob"]').evaluate((k) => getComputedStyle(k).animationName)
  check('Toggle squash: switch turns on', (await sound.getAttribute('aria-checked')) === 'true')
  check('Toggle squash: knob plays the squash keyframes', flip !== null && /squash/.test(anim), anim)
  check('Sound plays after turning it on', (await page.evaluate(() => window.__tones)) > 0)
  check('Sound choice is remembered', (await page.evaluate(() => localStorage.getItem('pratham.sound'))) === 'on')

  // Magnetic button: the hero CTA leans toward a nearby pointer.
  const cta = page.getByRole('link', { name: 'See the games' })
  const box = await cta.boundingBox()
  await page.mouse.move(box.x + box.width + 20, box.y + box.height / 2 + 10, { steps: 6 })
  await page.waitForTimeout(400)
  const pulled = await cta.evaluate((a) => a.style.translate)
  check('Magnetic button follows the pointer', /^[1-9]|\d+\.\d+px/.test(pulled) && pulled !== '0px 0px', pulled)
  await page.mouse.move(10, 400, { steps: 4 })

  // Search expand: "/" opens it, typing filters, Enter opens the project.
  await page.keyboard.press('/')
  await page.waitForTimeout(400)
  const search = page.getByRole('combobox')
  check('Search expand: "/" opens and focuses the field', await search.evaluate((el) => el === document.activeElement))
  await search.fill('garba')
  const options = await page.getByRole('option').allInnerTexts()
  check('Search filters results as you type', options.length === 1 && /Garba/.test(options[0]), options.join(' | '))
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await dialog.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {})
  check('Enter opens that project in a sheet', await dialog.isVisible())
  check('Sheet address can be linked to', /#game-80968788477163$/.test(page.url()), page.url())

  // Liquid heart inside the sheet.
  const heart = dialog.getByRole('button', { name: /Shortlist/ })
  await heart.click()
  await page.waitForTimeout(900)
  check('Liquid heart fills and is pressed', (await heart.getAttribute('aria-pressed')) === 'true')
  const level = await heart.locator('g[class*="heartLevel"]').evaluate((g) => getComputedStyle(g).translate)
  check('Liquid heart: the marigold level rose', /0px 2px|^0px 2px/.test(level) || level === '0px 2px', level)
  check('Shortlist is saved in this browser', (await page.evaluate(() => localStorage.getItem('pratham.shortlist'))).includes('game-80968788477163'))

  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  check('Escape closes the sheet', !(await dialog.isVisible()))

  // Tab pill glide: switch to Shortlist, the pill glides, list filters.
  await page.locator('#index').scrollIntoViewIfNeeded()
  await page.waitForTimeout(600)
  const pill = page.locator('#index [class*="tabPill"]')
  const before = await pill.evaluate((p) => p.getBoundingClientRect().left)
  await page.getByRole('tab', { name: /Shortlist/ }).click()
  await page.waitForTimeout(80)
  const mid = await pill.evaluate((p) => p.getBoundingClientRect().width)
  await page.waitForTimeout(700)
  const after = await pill.evaluate((p) => p.getBoundingClientRect())
  check('Tab pill glides to the new tab', after.left > before + 50, `${before} → ${after.left}`)
  check('Tab pill stretches mid-glide (inchworm)', mid > after.width + 20, `mid ${Math.round(mid)} vs ${Math.round(after.width)}`)
  const rows = await page.locator('#project-list li').count()
  check('Shortlist tab shows only shortlisted projects', rows === 1, `${rows} rows`)
  await page.keyboard.press('ArrowLeft')
  check('Arrow keys move between tabs', (await page.getByRole('tab', { name: /Websites/ }).getAttribute('aria-selected')) === 'true')
  await page.getByRole('tab', { name: /^All/ }).click()
  await page.waitForTimeout(800)

  // Velocity tilt: hovering rows shows a preview that leans with speed.
  const firstRow = page.locator('#project-list li').first()
  const rb = await firstRow.boundingBox()
  await page.mouse.move(rb.x + 40, rb.y + rb.height / 2)
  await page.mouse.move(rb.x + 700, rb.y + rb.height / 2, { steps: 4 })
  await page.waitForTimeout(60)
  const tilt = await page.locator('[class*="preview"]').first().evaluate((p) => ({ rot: parseFloat(p.style.rotate) || 0, scale: parseFloat(p.style.scale) || 0 }))
  check('Velocity tilt: preview appears over the list', tilt.scale > 0.2, JSON.stringify(tilt))
  check('Velocity tilt: preview leans with pointer speed', Math.abs(tilt.rot) > 1, JSON.stringify(tilt))
  await page.waitForTimeout(1200)
  const settled = await page.locator('[class*="preview"]').first().evaluate((p) => Math.abs(parseFloat(p.style.rotate) || 0))
  check('Velocity tilt: preview rights itself when still', settled < 1, settled)
  await page.mouse.move(5, 5)

  // Skeleton handoff on the list's pictures (phones show them; here, the plates).
  await page.locator('#games').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1500)
  check('Skeleton hands over to the loaded picture', (await attr(page, '#games [data-loaded]', 'data-loaded')) === 'true')

  // Hold to confirm: a short press does nothing, a full hold clears.
  await page.locator('#index').scrollIntoViewIfNeeded()
  const hold = page.locator('#index button[class*="hold"]')
  await hold.scrollIntoViewIfNeeded()
  const hb = await hold.boundingBox()
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(400)
  await page.mouse.up()
  await page.waitForTimeout(600)
  check('Hold to confirm: letting go early cancels', (await page.evaluate(() => JSON.parse(localStorage.getItem('pratham.shortlist')).length)) === 1)
  await page.mouse.down()
  await page.waitForTimeout(1500)
  await page.mouse.up()
  await page.waitForTimeout(200)
  check('Hold to confirm: a full hold clears the shortlist', (await page.evaluate(() => JSON.parse(localStorage.getItem('pratham.shortlist')).length)) === 0)
  check('Hold to confirm: shows what happened', /cleared/i.test(await hold.innerText()), await hold.innerText())

  // Origin-aware menu: opens from the click point, links jump, Escape returns focus.
  const menuBtn = page.getByRole('button', { name: 'Menu' })
  const mb = await menuBtn.boundingBox()
  await page.mouse.click(mb.x + 12, mb.y + mb.height / 2)
  await page.waitForTimeout(700)
  const panel = page.locator('#site-menu')
  const origin = await panel.evaluate((p) => ({ o: p.style.transformOrigin, s: p.dataset.state, left: p.getBoundingClientRect().left }))
  const ox = parseFloat(origin.o)
  check('Origin-aware menu opens', origin.s === 'open')
  check('Menu grows from where it was clicked', Math.abs(origin.left + ox - (mb.x + 12)) < 3, `${origin.o}`)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  check('Escape closes the menu and returns focus', (await panel.count()) === 0 && (await menuBtn.evaluate((b) => b === document.activeElement)))
  await menuBtn.focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(600)
  const kOrigin = await panel.evaluate((p) => p.style.transformOrigin)
  check('From the keyboard it grows from the button middle', parseFloat(kOrigin) > parseFloat(origin.o), kOrigin)
  await page.getByRole('link', { name: 'Experience' }).click()
  await page.waitForTimeout(1600)
  const top = await page.locator('#experience').evaluate((s) => s.getBoundingClientRect().top)
  check('Menu link scrolls to its chapter', Math.abs(top) < 80, top)
  check('Page tone changes on the light chapters', (await page.evaluate(() => document.documentElement.dataset.tone)) === 'light')

  // Copy the Discord ID.
  await page.locator('#contact').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Copy Discord ID' }).click()
  await page.waitForTimeout(200)
  check('Copy Discord ID', (await page.evaluate(() => navigator.clipboard.readText())) === '1144993588749545553')

  // Motion toggle pauses idle motion.
  await page.getByRole('switch', { name: 'Motion' }).last().click()
  check('Motion switch pauses motion', (await page.evaluate(() => document.documentElement.dataset.motion)) === 'paused')

  // Old addresses from the four-view site land on the page.
  await page.goto(`${url}#/gallery`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(400)
  check('Old #/gallery address lands on the page', !page.url().includes('#/') && (await page.locator('#hero-title').count()) === 1, page.url())

  // Links that open new tabs are safe.
  const unsafe = await page.locator('a[target="_blank"]:not([rel~="noopener"])').count()
  check('Every new-tab link has rel="noopener"', unsafe === 0, `${unsafe} unsafe`)
  check('No console errors (desktop)', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

// ---------------------------------------------- button to progress (save-data)
{
  const { ctx, page, errors } = await newPage({}, { saveData: true })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  check('Save-data: planet waits for the visitor', (await attr(page, '#top', 'data-phase')) === 'waiting')
  const btn = page.getByRole('button', { name: 'Load the 3D planet' })
  await btn.click()
  const steps = new Set()
  let sawDone = false
  for (let i = 0; i < 300; i++) {
    const { s, t } = await page.evaluate(() => {
      const el = document.querySelector('#top [data-state][class*="progress"]')
      return { s: el?.dataset.state ?? null, t: el?.querySelector('[class*="progressLabel"] span')?.textContent ?? '' }
    })
    if (s === 'working' && t) steps.add(t)
    if (s === 'done') {
      sawDone = true
      break
    }
    await page.waitForTimeout(30)
  }
  check('Button to progress: says it finished', sawDone)
  await page.waitForSelector('#top[data-phase="ready"]', { timeout: 20000 }).catch(() => {})
  check('Button to progress: reports real loading steps', steps.size >= 2, [...steps].join(' → '))
  check('Button to progress: ends loaded', (await attr(page, '#top', 'data-phase')) === 'ready')
  check('No console errors (save-data)', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

// -------------------------------------------------------------------- phone
{
  const { ctx, page, errors } = await newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  check('Phone: no sideways scrolling', overflow <= 0, `${overflow}px`)
  await page.locator('#project-list').scrollIntoViewIfNeeded()
  await page.waitForTimeout(1500)
  const loaded = await page.locator('#project-list [data-loaded="true"]').count()
  check('Phone: list thumbnails load and hand over', loaded >= 2, `${loaded} loaded`)
  await page.locator('#project-list li button').first().tap()
  await page.waitForTimeout(800)
  check('Phone: tapping a row opens its sheet', await page.getByRole('dialog').isVisible())
  check('No console errors (phone)', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

// ----------------------------------------------------------- reduced motion
{
  const { ctx, page, errors } = await newPage({ reducedMotion: 'reduce' })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  check('Reduced motion: motion starts paused', (await page.evaluate(() => document.documentElement.dataset.motion)) === 'paused')
  const scrambled = await page.locator('[data-c][data-s]').count()
  check('Reduced motion: text appears without decoding', scrambled === 0, `${scrambled}`)
  const hidden = await page.locator('#games [data-reveal]').first().evaluate((e) => getComputedStyle(e).opacity)
  check('Reduced motion: nothing waits to be revealed', hidden === '1', hidden)
  check('No console errors (reduced motion)', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

// ------------------------------------------------------------------ no WebGL
{
  const { ctx, page, errors } = await newPage({}, { noWebgl: true })
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  check('No WebGL: the line drawing stays as the hero', (await page.locator('#top svg[class*="plate"]').isVisible()) && (await attr(page, '#top', 'data-phase')) === 'waiting')
  check('No WebGL: no load button offered', (await page.getByRole('button', { name: 'Load the 3D planet' }).count()) === 0)
  check('No console errors (no WebGL)', errors.length === 0, errors.join(' | '))
  await ctx.close()
}

await browser.close()
console.table(results)
const failed = results.filter((r) => r.result !== 'pass').length
console.log(`${results.length - failed} passed, ${failed} failed`)
if (failed) process.exit(1)
