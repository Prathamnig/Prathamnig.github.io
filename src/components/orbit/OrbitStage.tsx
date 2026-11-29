import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { links } from '../../content/links'
import { profile } from '../../content/profile'
import { hasGpuWebGL } from '../../lib/gpuCheck'
import { asset } from '../../lib/media'
import { useMotion } from '../../lib/motion'
import { BrandIcon, inkFor } from '../BrandIcon'
import { MEDALLION, RINGS, medallionRect, nodePosition, project } from './orbitMath'
import { allVisiblePhase, applyPlacements, frontPhase, placeNodes, squareFrame } from './orbitLayout'
import type { OrbitState } from './World'
import styles from './OrbitStage.module.css'

const World = lazy(() => import('./World'))

type GL = 'checking' | 'ok' | 'none' | 'lost'

const nodes = links.map((l) => ({ ring: l.ring, startAngle: l.startAngle }))

/** The medallion, its rings and the seven links. Draws a designed still
 * version first, then hands over to the full-screen 3D world when the device
 * has a real graphics chip. */
export function OrbitStage({ onLiveChange }: { onLiveChange?: (live: boolean) => void }) {
  const { paused, reduced } = useMotion()
  const squareRef = useRef<HTMLDivElement>(null)
  const nodeLayer = useRef<HTMLUListElement>(null)
  const nodeEls = useRef<(HTMLElement | null)[]>([])
  const [size, setSize] = useState(0)
  const [gl, setGl] = useState<GL>('checking')
  const [load3d, setLoad3d] = useState(false)
  const [ready3d, setReady3d] = useState(false)
  const [active, setActive] = useState(-1)
  const [armed, setArmed] = useState(-1)
  const [tabVisible, setTabVisible] = useState(true)
  const lastPointer = useRef('mouse')
  const pointerDownAt = useRef(-Infinity)
  const drag = useRef<{ x: number; id: number } | null>(null)
  const room = useRef({ left: 0, right: 0 })

  const state = useRef<OrbitState>({
    phase: 0,
    targetPhase: null,
    autoRotate: false,
    active: -1,
    dragging: false,
    pointer: { x: 0, y: 0 },
    tiltEnabled: false,
    stage: { cx: 0, cy: 0, size: 0 },
    wake: () => {},
  })

  const restPhase = useMemo(() => (size ? allVisiblePhase(nodes, size, 0) : 0), [size])

  // Measure the stage: its size, and where its centre sits on the page.
  useLayoutEffect(() => {
    const el = squareRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      room.current = { left: r.left, right: document.documentElement.clientWidth - r.right }
      state.current.stage = {
        cx: r.left + window.scrollX + r.width / 2,
        cy: r.top + window.scrollY + r.height / 2,
        size: r.width,
      }
      state.current.wake()
    }
    const ro = new ResizeObserver(([entry]) => {
      measure()
      setSize(Math.round(entry.contentRect.width))
    })
    ro.observe(el)
    window.addEventListener('resize', measure)
    // Text above the stage can change height when the fonts arrive.
    document.fonts?.ready.then(measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  // Start the 3D world once the page has painted its text, and only on a
  // real graphics chip (checked off the main thread).
  useEffect(() => {
    let cancelled = false
    let timer = 0
    hasGpuWebGL().then((ok) => {
      if (cancelled) return
      setGl(ok ? 'ok' : 'none')
      if (!ok) return
      timer = window.setTimeout(() => {
        const start = () => !cancelled && setLoad3d(true)
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(start, { timeout: 1200 })
        else start()
      }, 50)
    })
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [])

  // Stop drawing while the tab is hidden.
  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const show3d = gl === 'ok' && load3d
  const live = show3d && ready3d

  useEffect(() => {
    onLiveChange?.(live)
  }, [live, onLiveChange])

  // Keep the shared state in step with React state (before paint, so the
  // render loop never sees an old value).
  useLayoutEffect(() => {
    const s = state.current
    s.active = active >= 0 ? active : armed
    s.autoRotate = !paused
    s.tiltEnabled = !paused && window.matchMedia('(hover: hover) and (pointer: fine)').matches
    s.wake()
  }, [active, armed, paused])

  // Without the 3D world, place the links once at the resting phase.
  useLayoutEffect(() => {
    if (!size || live) return
    state.current.phase = restPhase
    const frame = squareFrame(size, room.current)
    applyPlacements(nodeEls.current, placeNodes(nodes, restPhase, frame), active >= 0 ? active : armed, frame)
    const layer = nodeLayer.current
    if (layer) {
      layer.style.opacity = ''
      layer.dataset.faded = 'false'
    }
  }, [size, live, restPhase, active, armed])

  // Tilt toward the mouse while the hero is on screen.
  useEffect(() => {
    if (!live) return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const s = state.current
      const cy = s.stage.cy - window.scrollY
      s.pointer.x = Math.max(-1, Math.min(1, (e.clientX - s.stage.cx) / (window.innerWidth / 2)))
      s.pointer.y = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight / 2)))
      if (s.tiltEnabled && window.scrollY < window.innerHeight) s.wake()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [live])

  // A tap anywhere else disarms a link that was tapped once.
  useEffect(() => {
    if (armed < 0) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      if (!t?.closest('[data-orbit-node]')) setArmed(-1)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [armed])

  const bringToFront = useCallback(
    (i: number) => {
      if (!size) return
      const p = placeNodes(nodes, state.current.phase, squareFrame(size))[i]
      if (p.hidden || p.z < -0.6) {
        state.current.targetPhase = frontPhase(nodes[i])
        state.current.wake()
      }
    },
    [size],
  )

  // Drag to spin, mouse only. Touch keeps scrolling the page.
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!live || e.pointerType !== 'mouse' || e.button !== 0) return
    if ((e.target as HTMLElement).closest('[data-orbit-node]')) return
    drag.current = { x: e.clientX, id: e.pointerId }
    state.current.dragging = true
    state.current.targetPhase = null
    state.current.wake()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    state.current.phase = (state.current.phase + (e.clientX - d.x) * 0.4) % 360
    d.x = e.clientX
    state.current.wake()
  }
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return
    drag.current = null
    state.current.dragging = false
  }

  return (
    <div className={styles.stage} data-live={live ? 'true' : 'false'}>
      <div
        ref={squareRef}
        className={styles.square}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {size > 0 && <StaticArt size={size} hidden={live} />}

        {/* Inside the square for the still version; a fixed full-screen layer
            that follows the 3D camera once the world is running. */}
        <ul
          ref={nodeLayer}
          className={live ? styles.nodesLive : styles.nodes}
          aria-label="My accounts"
        >
          {links.map((l, i) => {
            const isActive = active === i || armed === i
            return (
              <li key={l.name}>
                <a
                  ref={(el) => {
                    nodeEls.current[i] = el
                  }}
                  data-orbit-node
                  aria-label={`${l.name}: ${l.handle} (opens in a new tab)`}
                  data-active={isActive ? 'true' : 'false'}
                  className={styles.node}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ '--platform': l.color, '--on-platform': inkFor(l.color) } as CSSProperties}
                  onPointerDown={(e) => {
                    lastPointer.current = e.pointerType
                    pointerDownAt.current = performance.now()
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setActive(i)
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') setActive((a) => (a === i ? -1 : a))
                  }}
                  onFocus={() => {
                    setActive(i)
                    // Keyboard focus: bring the hero back into view, and swing a hidden
                    // link round to the front. A tap or click never moves the orbit, so
                    // the link stays under the finger.
                    if (performance.now() - pointerDownAt.current > 600) {
                      if (live && window.scrollY > 8) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
                      bringToFront(i)
                    }
                  }}
                  onBlur={() => setActive((a) => (a === i ? -1 : a))}
                  onClick={(e) => {
                    // Touch: the first tap shows the label and holds the orbit still,
                    // the second tap opens the link.
                    if (lastPointer.current !== 'mouse' && armed !== i) {
                      e.preventDefault()
                      setArmed(i)
                    }
                    lastPointer.current = 'mouse'
                  }}
                >
                  <span className={styles.disc}>
                    <BrandIcon path={l.icon} size={19} />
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

      {show3d && (
        <Suspense fallback={null}>
          <World
            nodes={nodes}
            nodeEls={nodeEls}
            nodeLayer={nodeLayer}
            state={state}
            photoUrl={asset(profile.photo.src)}
            running={tabVisible}
            reduced={reduced}
            onReady={() => setReady3d(true)}
            onContextLost={() => {
              setReady3d(false)
              setGl('lost')
            }}
          />
        </Suspense>
      )}
    </div>
  )
}

/** The designed still version: drawn rings and the arched photo. Shown before
 * the 3D world is ready, and instead of it when WebGL is missing or lost. */
function StaticArt({ size, hidden }: { size: number; hidden: boolean }) {
  const rect = medallionRect(size)
  const w = rect.right - rect.left
  const h = rect.bottom - rect.top
  const rim = Math.max(3, (0.09 / MEDALLION.width) * w)

  const ringPaths = useMemo(
    () =>
      RINGS.map((_, ri) => {
        let d = ''
        for (let a = 0; a <= 360; a += 3) {
          const s = project(nodePosition(ri + 1, a), size)
          d += `${a === 0 ? 'M' : 'L'}${s.x.toFixed(1)} ${s.y.toFixed(1)}`
        }
        return d
      }),
    [size],
  )

  return (
    <div className={styles.static} data-hidden={hidden ? 'true' : 'false'}>
      <svg className={styles.rings} viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        {ringPaths.map((d, i) => (
          <path key={i} d={d} fill="none" />
        ))}
      </svg>
      <div
        className={styles.arch}
        style={{
          left: rect.left,
          top: rect.top,
          width: w,
          height: h,
          borderWidth: rim,
          borderTopLeftRadius: w / 2,
          borderTopRightRadius: w / 2,
        }}
      >
        <img src={asset(profile.photo.src)} alt={profile.photo.alt} width={344} height={471} decoding="async" />
      </div>
    </div>
  )
}
