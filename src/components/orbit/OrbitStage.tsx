import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { links } from '../../content/links'
import { profile } from '../../content/profile'
import { hasGpuWebGL } from '../../lib/gpuCheck'
import { asset } from '../../lib/media'
import { useMotion } from '../../lib/motion'
import { BrandIcon, inkFor } from '../BrandIcon'
import {
  RINGS,
  SPEED,
  nodeAngle,
  phaseToFront,
  portraitRect,
  project,
  ringPoint,
  tiltPoint,
} from './orbitMath'
import type { OrbitState } from './World'
import styles from './OrbitStage.module.css'

const World = lazy(() => import('./World'))

type GL = 'checking' | 'ok' | 'none' | 'lost'
const START_PHASE = 18

/** Reads the cut-out's transparency once, so a link that passes behind the
 * photo can be hidden (and made unclickable) exactly where the photo is. */
function useAlphaMask(src: string) {
  const mask = useRef<{ w: number; h: number; data: Uint8ClampedArray } | null>(null)
  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      const w = 86
      const h = Math.round((w * img.naturalHeight) / img.naturalWidth)
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(img, 0, 0, w, h)
      mask.current = { w, h, data: ctx.getImageData(0, 0, w, h).data }
    }
    img.src = src
  }, [src])
  return mask
}

/** The hero centrepiece: the portrait with three tilted rings and the seven
 * accounts orbiting on them. The links are real <a> elements on top of the
 * canvas; the 3D scene (when the device can draw it) sits underneath. */
export function OrbitStage() {
  const { paused, reduced } = useMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const nodeEls = useRef<(HTMLAnchorElement | null)[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [gl, setGl] = useState<GL>('checking')
  const [ready3d, setReady3d] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const [tabVisible, setTabVisible] = useState(true)
  const [active, setActive] = useState(-1)
  const [armed, setArmed] = useState(-1)
  const [colourOn, setColourOn] = useState(false)
  const mask = useAlphaMask(asset(profile.photo.cutout))

  const state = useRef<OrbitState>({ phase: START_PHASE, rx: 0, ry: 0, colour: 0, aspect: 1.5 })
  const loop = useRef({
    target: null as number | null,
    pointer: { x: 0, y: 0 },
    dragging: null as null | { x: number; id: number },
    hold: false,
  })
  const lastPointer = useRef('mouse')
  const pointerDownAt = useRef(-Infinity)

  // Measure the stage.
  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width)
      const h = Math.round(e.contentRect.height)
      setSize({ w, h })
      state.current.aspect = w / Math.max(1, h)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Only animate while the hero is on screen and the tab is visible.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting))
    io.observe(el)
    const onVis = () => setTabVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  // Start 3D after the text has painted, and only on a real graphics chip.
  useEffect(() => {
    let cancelled = false
    hasGpuWebGL().then((ok) => {
      if (cancelled) return
      if (!ok) return setGl('none')
      const go = () => !cancelled && setGl('ok')
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 1200 })
      else window.setTimeout(go, 200)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Pointer tilt (mouse only).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = stageRef.current?.getBoundingClientRect()
      if (!r) return
      loop.current.pointer.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)))
      loop.current.pointer.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)))
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  // A tap anywhere else disarms a link that was tapped once.
  useEffect(() => {
    if (armed < 0) return
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement | null)?.closest('[data-orbit-node]')) setArmed(-1)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [armed])

  loop.current.hold = active >= 0 || armed >= 0

  // The one animation loop: moves the orbit, eases the tilt and colour, and
  // places the seven links. Runs for both the 3D and the still version.
  const running = onScreen && tabVisible && size.w > 0
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = state.current
      const L = loop.current
      if (L.target !== null) {
        const d = L.target - s.phase
        s.phase += d * Math.min(1, dt * 5)
        if (Math.abs(d) < 0.05) L.target = null
      } else if (!paused && !L.hold && !L.dragging) {
        s.phase += SPEED * dt
      }
      const tiltOn = fine && !reduced
      const tx = tiltOn ? L.pointer.y * 0.09 : 0
      const ty = tiltOn ? L.pointer.x * 0.2 : 0
      s.rx += (tx - s.rx) * Math.min(1, dt * 4)
      s.ry += (ty - s.ry) * Math.min(1, dt * 4)
      const wantColour = colourOn ? 1 : 0
      s.colour += (wantColour - s.colour) * Math.min(1, dt * (reduced ? 30 : 3.5))
      placeNodes()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // placeNodes reads refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, paused, reduced, colourOn, size.w, size.h])

  function behindPhoto(x: number, y: number) {
    const m = mask.current
    if (!m) return true
    const r = portraitRect(size.w, size.h)
    // Pad a little so a half-covered disc counts as covered.
    const u = (x - r.left) / r.width
    const v = (y - r.top) / r.height
    if (u < -0.08 || u > 1.08 || v < -0.05 || v > 1.05) return false
    const probe = (uu: number, vv: number) => {
      const px = Math.round(Math.min(1, Math.max(0, uu)) * (m.w - 1))
      const py = Math.round(Math.min(1, Math.max(0, vv)) * (m.h - 1))
      return m.data[(py * m.w + px) * 4 + 3] > 100
    }
    const du = 20 / r.width
    const dv = 20 / r.height
    return probe(u, v) || probe(u - du, v) || probe(u + du, v) || probe(u, v - dv) || probe(u, v + dv)
  }

  function placeNodes() {
    const { w, h } = size
    if (!w) return
    const s = state.current
    links.forEach((l, i) => {
      const el = nodeEls.current[i]
      if (!el) return
      const ring = l.ring - 1
      const p = tiltPoint(ringPoint(ring, nodeAngle(ring, l.startAngle, s.phase), w, h), s.rx, s.ry)
      const sp = project(p, w, h)
      const hidden = sp.z < 0 && behindPhoto(sp.x, sp.y)
      const depth = Math.max(0, Math.min(1, (sp.z + RINGS[ring].r) / (2 * RINGS[ring].r)))
      const scale = 0.78 + depth * 0.32
      el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`
      el.style.zIndex = String(Math.round(depth * 100) + (el.dataset.active === 'true' ? 200 : 0))
      if (el.dataset.hidden !== String(hidden)) el.dataset.hidden = String(hidden)
      el.dataset.side = sp.x > w / 2 ? 'right' : 'left'
    })
  }

  // Place the links once whenever the layout changes, even when not animating.
  useLayoutEffect(() => {
    placeNodes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h, active, armed])

  const bringToFront = (i: number) => {
    const l = links[i]
    loop.current.target = phaseToFront(l.ring - 1, l.startAngle, state.current.phase)
  }

  // Drag to spin, mouse only. Touch keeps scrolling the page.
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    if ((e.target as HTMLElement).closest('[data-orbit-node]')) return
    loop.current.dragging = { x: e.clientX, id: e.pointerId }
    loop.current.target = null
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = loop.current.dragging
    if (!d || d.id !== e.pointerId) return
    state.current.phase += (e.clientX - d.x) * 0.35
    d.x = e.clientX
    if (!running) placeNodes()
  }
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (loop.current.dragging?.id === e.pointerId) loop.current.dragging = null
  }

  const live = gl === 'ok' && ready3d
  const rect = size.w ? portraitRect(size.w, size.h) : null
  const ringPaths = useMemo(() => {
    if (!size.w) return []
    return RINGS.map((_, ri) => {
      let d = ''
      for (let a = 0; a <= 360; a += 4) {
        const sp = project(ringPoint(ri, a, size.w, size.h), size.w, size.h)
        d += `${a === 0 ? 'M' : 'L'}${sp.x.toFixed(1)} ${sp.y.toFixed(1)}`
      }
      return d
    })
  }, [size.w, size.h])

  return (
    <div className={styles.wrap}>
      <div
        ref={stageRef}
        className={styles.stage}
        data-live={live ? 'true' : 'false'}
        data-dragging="false"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* Still version: drawn first, and kept when WebGL is missing or lost. */}
        {rect && (
          <div className={styles.still} aria-hidden="true">
            <svg className={styles.rings} viewBox={`0 0 ${size.w} ${size.h}`}>
              {ringPaths.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </svg>
            <img
              className={styles.photo}
              data-colour={colourOn ? 'true' : 'false'}
              src={asset(profile.photo.cutout)}
              alt=""
              width={344}
              height={640}
              fetchPriority="high"
              style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
            />
          </div>
        )}

        {gl === 'ok' && (
          <Suspense fallback={null}>
            <World
              state={state}
              photoUrl={asset(profile.photo.cutout)}
              running={running}
              onReady={() => setReady3d(true)}
              onContextLost={() => {
                setReady3d(false)
                setGl('lost')
              }}
            />
          </Suspense>
        )}

        {/* Hovering the photo shows it in colour. */}
        {rect && (
          <button
            type="button"
            className={styles.photoHit}
            style={{ left: rect.left + rect.width * 0.15, top: rect.top + rect.height * 0.08, width: rect.width * 0.7, height: rect.height * 0.62 }}
            aria-pressed={colourOn}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setColourOn(true)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setColourOn(false)}
            onClick={(e) => {
              if (e.detail === 0 || lastPointer.current !== 'mouse') setColourOn((c) => !c)
            }}
            onPointerDown={(e) => {
              lastPointer.current = e.pointerType
            }}
          >
            <span className="visually-hidden">Show my photo in colour</span>
          </button>
        )}

        <ul className={styles.nodes} aria-label="My accounts">
          {links.map((l, i) => {
            const isActive = active === i || armed === i
            return (
              <li key={l.name}>
                <a
                  ref={(el) => {
                    nodeEls.current[i] = el
                  }}
                  data-orbit-node
                  data-active={isActive ? 'true' : 'false'}
                  data-hidden="false"
                  className={styles.node}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${l.name}: ${l.handle} (opens in a new tab)`}
                  style={{ '--platform': l.color, '--on-platform': inkFor(l.color) } as CSSProperties}
                  onPointerDown={(e) => {
                    lastPointer.current = e.pointerType
                    pointerDownAt.current = performance.now()
                  }}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
                  onPointerLeave={(e) => e.pointerType === 'mouse' && setActive((a) => (a === i ? -1 : a))}
                  onFocus={() => {
                    setActive(i)
                    // Keyboard: swing a hidden link round to the front.
                    if (performance.now() - pointerDownAt.current > 600) bringToFront(i)
                  }}
                  onBlur={() => setActive((a) => (a === i ? -1 : a))}
                  onClick={(e) => {
                    // Touch: first tap shows the label and holds the orbit, second tap opens.
                    if (lastPointer.current !== 'mouse' && armed !== i) {
                      e.preventDefault()
                      setArmed(i)
                    }
                    lastPointer.current = 'mouse'
                  }}
                >
                  <span className={styles.disc}>
                    <BrandIcon path={l.icon} size={18} />
                  </span>
                  <span className={styles.label} aria-hidden="true">
                    <span className={styles.labelName}>{l.name}</span>
                    <span className={styles.labelHandle}>{l.handle}</span>
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>

    </div>
  )
}
