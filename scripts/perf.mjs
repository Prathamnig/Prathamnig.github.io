// Scroll smoothness check: scrolls most of the page over 4 seconds and reports
// frame times (a phone-sized window with the CPU slowed 4x, and a desktop),
// then checks that the 3D scene stops drawing when nothing moves.
// Needs the dev or preview server running. Run: npm run perf -- <url>

import { chromium } from '@playwright/test'
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [w, h, mobile, throttle] of [[390, 844, true, 4], [1440, 900, false, 1]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile })
  const cdp = await p.context().newCDPSession(p)
  await p.goto(process.argv[2] || 'http://localhost:5173/', { waitUntil: 'networkidle' })
  await p.waitForFunction(() => document.querySelector('[data-live]')?.dataset.live === 'true', null, { timeout: 20000 })
  await p.waitForTimeout(1500)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
  const r = await p.evaluate(async () => {
    const max = document.documentElement.scrollHeight - innerHeight
    const times = []
    let last = performance.now()
    await new Promise((done) => {
      const t0 = performance.now()
      const tick = (now) => {
        times.push(now - last); last = now
        const k = Math.min(1, (now - t0) / 4000)
        window.scrollTo(0, max * k * 0.8) // scroll 80% of the page over 4 s
        if (k < 1) requestAnimationFrame(tick); else done()
      }
      requestAnimationFrame(tick)
    })
    times.shift()
    const s = [...times].sort((a, b) => a - b)
    const pct = (q) => s[Math.floor(q * (s.length - 1))]
    return { frames: times.length, avgFps: Math.round(1000 / (times.reduce((a, b) => a + b, 0) / times.length)), p50: pct(0.5).toFixed(1), p95: pct(0.95).toFixed(1), worst: s[s.length - 1].toFixed(1), over33: times.filter((t) => t > 33.4).length }
  })
  // Idle check: after scrolling stops and with the hero away, the scene should stop drawing.
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  const idle = await p.evaluate(async () => {
    const c = document.querySelector('canvas'); const gl = c.getContext('webgl2')
    let draws = 0
    const orig = gl.drawElements.bind(gl); gl.drawElements = (...a) => { draws++; return orig(...a) }
    const orig2 = gl.drawArrays.bind(gl); gl.drawArrays = (...a) => { draws++; return orig2(...a) }
    await new Promise((r) => setTimeout(r, 1500)); const d1 = draws
    window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 1500))
    return { drawCallsWhileIdleBelowHero: d1, drawCallsWithHeroSpinning: draws - d1 }
  })
  console.log(`${w}x${h} cpu x${throttle}`, JSON.stringify(r), JSON.stringify(idle))
  await p.close()
}
await b.close()
