// Interaction checks in a real browser: keyboard, touch, reduced motion,
// no WebGL, a lost WebGL context, drag, and the Discord copy button.
// Needs the dev or preview server running.
// Run: npm run test:ui            (uses http://localhost:5173)
//      npm run test:ui -- <url>

import { chromium } from '@playwright/test'

const url = process.argv[2] || 'http://localhost:5173/'
const results = []
const ok = (name, pass, detail = '') => results.push({ check: name, result: pass ? 'pass' : 'FAIL', detail })
// Real graphics chip, like a visitor's browser. Headless Chromium otherwise
// draws in software, and the site deliberately shows its still version then.
const gl = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist']

const nodeState = (page) =>
  page.$$eval('[data-orbit-node]', (els) =>
    els.map((a) => {
      const r = a.getBoundingClientRect()
      const label = a.querySelector('span[aria-hidden="true"]')
      const lr = label ? label.getBoundingClientRect() : null
      return {
        name: a.getAttribute('aria-label'),
        hidden: a.dataset.hidden,
        active: a.dataset.active,
        x: Math.round(r.left),
        y: Math.round(r.top),
        w: Math.round(r.width),
        labelShown: !!label && getComputedStyle(label).display !== 'none',
        labelLeft: lr ? Math.round(lr.left) : null,
        labelRight: lr ? Math.round(lr.right) : null,
      }
    }),
  )

const waitLive = (page) =>
  page.waitForFunction(() => document.querySelector('[data-live]')?.getAttribute('data-live') === 'true', null, { timeout: 20000 })

// 1. Keyboard only, desktop
{
  const b = await chromium.launch({ args: gl })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  await p.goto(url, { waitUntil: 'networkidle' })
  await waitLive(p)
  const order = []
  for (let i = 0; i < 16; i++) {
    await p.keyboard.press('Tab')
    order.push(await p.evaluate(() => {
      const el = document.activeElement
      return (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40)
    }))
  }
  ok('Tab order', order[0] === 'Skip to content', order.join(' | '))

  // Focus every orbit link: each must end up visible with its label on screen.
  let allGood = true
  const notes = []
  const count = await p.locator('[data-orbit-node]').count()
  for (let i = 0; i < count; i++) {
    await p.locator('[data-orbit-node]').nth(i).focus()
    await p.waitForTimeout(1200)
    const s = (await nodeState(p))[i]
    const vw = 1440
    const good = s.hidden === 'false' && s.labelShown && s.labelLeft >= 0 && s.labelRight <= vw
    if (!good) allGood = false
    notes.push(`${s.name.split(':')[0]} ${good ? 'ok' : JSON.stringify(s)}`)
  }
  ok('Every orbit link visible with label when focused', allGood, notes.join(', '))

  const focusRing = await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)
  ok('Visible focus ring on orbit link', focusRing !== 'none', `outline-style: ${focusRing}`)

  // Orbit holds still while a link has focus.
  const before = await nodeState(p)
  await p.waitForTimeout(1500)
  const after = await nodeState(p)
  ok('Orbit pauses while a link has focus', JSON.stringify(before.map((n) => [n.x, n.y])) === JSON.stringify(after.map((n) => [n.x, n.y])), JSON.stringify(before.map((n) => [n.x, n.y, n.active])) + ' -> ' + JSON.stringify(after.map((n) => [n.x, n.y, n.active])))

  // Pause button
  await p.locator('[data-orbit-node]').nth(0).blur()
  const pause = p.getByRole('button', { name: /pause motion/i })
  await pause.click()
  await p.waitForTimeout(300)
  const t1 = await nodeState(p)
  await p.waitForTimeout(1500)
  const t2 = await nodeState(p)
  const pos1 = JSON.stringify(t1.map((n) => [n.x, n.y]))
  const pos2 = JSON.stringify(t2.map((n) => [n.x, n.y]))
  ok('Pause motion stops the orbit', pos1 === pos2, pos1 === pos2 ? '' : `${pos1} -> ${pos2}`)
  ok('Button now offers Play motion', (await p.getByRole('button', { name: /play motion/i }).count()) === 1)
  await p.getByRole('button', { name: /play motion/i }).click()

  // Drag to rotate with the mouse
  const sq = await p.locator('[data-live] > div').first().boundingBox()
  const d1 = await nodeState(p)
  // Start on the medallion: no link ever sits there.
  await p.mouse.move(sq.x + sq.width / 2, sq.y + sq.height / 2)
  await p.mouse.down()
  await p.mouse.move(sq.x + sq.width / 2 + 200, sq.y + sq.height / 2, { steps: 10 })
  await p.mouse.up()
  const d2 = await nodeState(p)
  const moved = d1.some((n, i) => Math.abs(n.x - d2[i].x) + Math.abs(n.y - d2[i].y) > 20)
  ok('Dragging spins the rings', moved, JSON.stringify(d1.map((n) => [n.x, n.y])) + ' -> ' + JSON.stringify(d2.map((n) => [n.x, n.y])) + ' sq ' + JSON.stringify(sq))

  // Discord copy button
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin })
  await p.getByRole('button', { name: /copy discord id/i }).click()
  await p.waitForTimeout(300)
  const status = await p.locator('#contact [role="status"]').first().textContent()
  const clip = await p.evaluate(() => navigator.clipboard.readText())
  ok('Copy Discord ID copies and announces', clip === '1144993588749545553' && /copied/i.test(status), `status: "${status}", clipboard: "${clip}"`)
  await b.close()
}

// 2. Touch phone: first tap shows the label, second tap opens the link
{
  const b = await chromium.launch({ args: gl })
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const p = await ctx.newPage()
  await p.goto(url, { waitUntil: 'networkidle' })
  await waitLive(p)
  const states = await nodeState(p)
  const i = states.findIndex((s) => s.hidden === 'false')
  const node = p.locator('[data-orbit-node]').nth(i)
  let popup = null
  ctx.on('page', (pg) => (popup = pg))
  // The node is moving, so tap where it is right now, like a person would.
  const b0 = await node.boundingBox()
  await p.touchscreen.tap(b0.x + b0.width / 2, b0.y + b0.height / 2)
  await p.waitForTimeout(400)
  const s1 = (await nodeState(p))[i]
  ok('Touch: first tap shows the label and does not open', s1.active === 'true' && s1.labelShown && !popup, `label: ${s1.labelShown}, opened: ${!!popup}`)
  await p.waitForTimeout(800)
  const box = await node.boundingBox()
  await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  await p.waitForTimeout(1500)
  ok('Touch: second tap opens the link in a new tab', !!popup, popup ? popup.url() : 'no new tab')
  const ta = await p.$eval('[data-live] > div', (el) => getComputedStyle(el).touchAction)
  ok('Orbit lets the page scroll on touch', ta === 'pan-y', `touch-action: ${ta}`)
  // Page still scrolls when a swipe starts on the orbit
  const sq = await p.locator('[data-live] > div').first().boundingBox()
  const y0 = await p.evaluate(() => scrollY)
  await p.evaluate(({ x, y }) => {
    // Synthetic swipe: verify nothing on the stage cancels touchmove.
    const el = document.elementFromPoint(x, y)
    const ev = new TouchEvent('touchmove', { cancelable: true, bubbles: true })
    el.dispatchEvent(ev)
    window.__prevented = ev.defaultPrevented
  }, { x: sq.x + 10, y: sq.y + sq.height / 2 })
  const prevented = await p.evaluate(() => window.__prevented)
  await p.mouse.wheel(0, 400)
  await p.waitForTimeout(300)
  ok('Nothing on the orbit blocks scrolling', !prevented && (await p.evaluate(() => scrollY)) > y0)
  const sizes = await p.$$eval('[data-orbit-node]', (els) => els.map((a) => [a.getBoundingClientRect().width, a.getBoundingClientRect().height, getComputedStyle(a).display]))
  // Allow for sub-pixel rounding (43.99998 is a 44px box).
  ok('Orbit tap targets are at least 44px', sizes.every(([w, h]) => Math.round(w) >= 44 && Math.round(h) >= 44), JSON.stringify(sizes))
  await b.close()
}

// 3. Reduced motion
{
  const b = await chromium.launch({ args: gl })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  await p.goto(url, { waitUntil: 'networkidle' })
  await waitLive(p)
  const a = await nodeState(p)
  const tileA = await p.$eval('[data-state="shown"]', (e) => e.textContent)
  await p.waitForTimeout(4000)
  const c = await nodeState(p)
  const tileB = await p.$eval('[data-state="shown"]', (e) => e.textContent)
  ok('Reduced motion: starts paused', (await p.getByRole('button', { name: /play motion/i }).count()) === 1)
  ok('Reduced motion: orbit and tile stay still', JSON.stringify(a) === JSON.stringify(c) && tileA === tileB, `tile: ${tileA} / ${tileB}`)
  await b.close()
}

// 4. No WebGL at all
{
  const b = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2', '--disable-3d-apis'] })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(url, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2500)
  const live = await p.$eval('[data-live]', (e) => e.getAttribute('data-live'))
  const nodes = await nodeState(p)
  const photo = await p.$eval('[data-live] img', (img) => img.complete && img.naturalWidth > 0 && getComputedStyle(img.parentElement.parentElement).opacity === '1')
  ok('No WebGL: designed still version with photo', live === 'false' && photo && !(await p.$('canvas')))
  ok('No WebGL: all 7 links visible', nodes.length === 7 && nodes.every((n) => n.hidden === 'false'))
  ok('No WebGL: no errors', errors.length === 0, errors.join('; '))
  await b.close()
}

// 5. Software-only WebGL (no graphics chip): still version, no spinning scene
{
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  await p.goto(url, { waitUntil: 'networkidle' })
  await p.waitForTimeout(2500)
  const live = await p.$eval('[data-live]', (e) => e.getAttribute('data-live'))
  const nodes = await nodeState(p)
  ok('Software WebGL: still version, all 7 links visible', live === 'false' && !(await p.$('canvas')) && nodes.every((n) => n.hidden === 'false'))
  await b.close()
}

// 6. WebGL context lost while running
{
  const b = await chromium.launch({ args: gl })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  await p.goto(url, { waitUntil: 'networkidle' })
  await waitLive(p)
  await p.evaluate(() => {
    const c = document.querySelector('canvas')
    const g = c.getContext('webgl2') || c.getContext('webgl')
    g.getExtension('WEBGL_lose_context').loseContext()
  })
  await p.waitForTimeout(1500)
  const live = await p.$eval('[data-live]', (e) => e.getAttribute('data-live'))
  const nodes = await nodeState(p)
  ok('Lost WebGL context: falls back to the still version', live === 'false' && !(await p.$('canvas')))
  ok('Lost WebGL context: all 7 links visible', nodes.every((n) => n.hidden === 'false'))
  await b.close()
}

console.table(results.map(({ check, result }) => ({ check, result })))
for (const r of results) if (r.detail) console.log(`${r.result === 'pass' ? '  ' : '! '}${r.check}: ${r.detail}`)
process.exit(results.some((r) => r.result === 'FAIL') ? 1 : 0)
