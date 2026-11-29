import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { links } from '../../content/links'
import { profile } from '../../content/profile'
import { hasGpuWebGL } from '../../lib/gpuCheck'
import { asset } from '../../lib/media'
import { useMotion } from '../../lib/motion'
import { BrandIcon, inkFor } from '../BrandIcon'
import { MEDALLION, RINGS, medallionRect, nodePosition, project } from './orbitMath'
import { allVisiblePhase, applyPlacements, frontPhase, placeNodes } from './orbitLayout'
import type { OrbitState } from './OrbitScene'
import styles from './OrbitStage.module.css'

const OrbitScene = lazy(() => import('./OrbitScene'))

type GL = 'checking' | 'ok' | 'none' | 'lost'

const nodes = links.map((l) => ({ ring: l.ring, startAngle: l.startAngle }))

export function OrbitStage() {
  const { paused, setPaused } = useMotion()
  const squareRef = useRef<HTMLDivElement>(null)
  const nodeEls = useRef<(HTMLElement | null)[]>([])
  const [size, setSize] = useState(0)
  const [gl, setGl] = useState<GL>('checking')
  const [load3d, setLoad3d] = useState(false)
  const [ready3d, setReady3d] = useState(false)
  const [active, setActive] = useState(-1)
  const [armed, setArmed] = useState(-1)
  const [onScreen, setOnScreen] = useState(true)
  const [tabVisible, setTabVisible] = useState(true)
  const lastPointer = useRef('mouse')
  const pointerDownAt = useRef(-Infinity)
  const drag = useRef<{ x: number; id: number } | null>(null)

  const state = useRef<OrbitState>({
    phase: 0,
    targetPhase: null,
    autoRotate: false,
    active: -1,
    dragging: false,
    pointer: { x: 0, y: 0 },
    tiltEnabled: false,
    size: 0,
    room: { left: 0, right: 0 },
    wake: () => {},
  })

  const restPhase = useMemo(() => (size ? allVisiblePhase(nodes, size, 0) : 0), [size])

  // Measure the square stage.
  useLayoutEffect(() => {
    const el = squareRef.current
    if (!el) return
    const measureRoom = () => {
      const r = el.getBoundingClientRect()
      state.current.room = { left: r.left, right: document.documentElement.clientWidth - r.right }
    }
    const ro = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width)
      measureRoom()
      // Update the render loop's copy right away so it never draws with a stale size.
      state.current.size = next
      setSize(next)
    })
    ro.observe(el)
    window.addEventListener('resize', measureRoom)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measureRoom)
    }
  }, [])

  // Start the 3D scene once the page has painted its text, and only on a
  // real graphics chip (checked off the main thread).
  useEffect(() => {
    let cancelled = false
    let timer = 0
    hasGpuWebGL().then((ok) => {
      if (cancelled) return
      setGl(ok ? 'ok' : 'none')
      if (!ok) return
      // A short pause, then wait for an idle moment (or at most 1.2 s).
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

  // Pause rendering when the stage is off screen or the tab is hidden.
  useEffect(() => {
    const el = squareRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    const onVis = () => setTabVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  const show3d = gl === 'ok' && load3d
  const live = show3d && ready3d

  // Keep the shared state in step with React state (before paint, so the
  // render loop never sees an old value).
  useLayoutEffect(() => {
    const s = state.current
    s.size = size
    s.active = active >= 0 ? active : armed
    s.autoRotate = !paused
    s.tiltEnabled = !paused && window.matchMedia('(hover: hover) and (pointer: fine)').matches
    s.wake()
  }, [size, active, armed, paused])

  // Without a running 3D scene, place the nodes once at the resting phase.
  useLayoutEffect(() => {
    if (!size) return
    if (!live) state.current.phase = restPhase
    applyPlacements(
      nodeEls.current,
      placeNodes(nodes, state.current.phase, size),
      size,
      active >= 0 ? active : armed,
      state.current.room,
    )
  }, [size, live, restPhase, active, armed])

  // Tilt toward the mouse.
  useEffect(() => {
    if (!live) return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = squareRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = ((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2))
      const y = ((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2))
      state.current.pointer.x = Math.max(-1, Math.min(1, x))
      state.current.pointer.y = Math.max(-1, Math.min(1, y))
      if (state.current.tiltEnabled) state.current.wake()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [live])

  // A tap anywhere else disarms a node that was tapped once.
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
      const p = placeNodes(nodes, state.current.phase, size)[i]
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

        {show3d && size > 0 && (
          <div className={styles.canvas} data-ready={ready3d ? 'true' : 'false'}>
            <Suspense fallback={null}>
              <OrbitScene
                nodes={nodes}
                nodeEls={nodeEls}
                state={state}
                photoUrl={asset(profile.photo.src)}
                running={onScreen && tabVisible}
                size={size}
                onReady={() => setReady3d(true)}
                onContextLost={() => {
                  setReady3d(false)
                  setGl('lost')
                }}
              />
            </Suspense>
          </div>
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
                    // Keyboard focus swings a hidden link round to the front. A tap or
                    // click never moves the orbit, so the link stays under the finger.
                    if (performance.now() - pointerDownAt.current > 600) bringToFront(i)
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

      <div className={styles.controls}>
        <p className={styles.hint}>
          <span className={styles.hintPointer}>
            {live ? profile.hero.orbitHintPointer : profile.hero.orbitHintStill}
          </span>
          <span className={styles.hintTouch}>{profile.hero.orbitHintTouch}</span>
        </p>
        <button type="button" className={styles.pause} onClick={() => setPaused(!paused)}>
          <PauseGlyph paused={paused} />
          {paused ? 'Play motion' : 'Pause motion'}
        </button>
      </div>
    </div>
  )
}

function PauseGlyph({ paused }: { paused: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
      {paused ? (
        <path d="M4.5 2.8v10.4L13 8z" fill="currentColor" />
      ) : (
        <>
          <rect x="3.5" y="2.8" width="3" height="10.4" rx="0.6" fill="currentColor" />
          <rect x="9.5" y="2.8" width="3" height="10.4" rx="0.6" fill="currentColor" />
        </>
      )}
    </svg>
  )
}

/** The designed still version: drawn rings and the arched photo. Shown before
 * the 3D scene is ready, and instead of it when WebGL is missing or lost. */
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
