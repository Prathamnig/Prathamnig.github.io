import { useEffect, useRef } from 'react'
import { useMotion } from '../../lib/motion'
import { clamp, lerp, Spring } from '../../lib/spring'
import styles from './HandView.module.css'

/* ------------------------------------------------------------------------
   The hand: a blocky glove drawn in SVG, one rounded block per finger joint.
   Each finger has a spring for how far it is extended (0 = folded into the
   palm, 1 = straight) and one for how far it fans out. A gesture is just a
   set of targets; the springs carry the motion between gestures, so a new
   gesture picked mid-move blends instead of restarting.
   ------------------------------------------------------------------------ */

export type FingerId = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'
export const FINGERS: FingerId[] = ['thumb', 'index', 'middle', 'ring', 'pinky']

export type Gesture = {
  /** Extension per finger, thumb to pinky (0 folded, 1 straight). */
  extend: [number, number, number, number, number]
  /** Extra fan-out in degrees per finger. */
  spread?: [number, number, number, number, number]
  /** Wrist turn in degrees (positive leans right). */
  wrist?: number
}

type FingerShape = { x: number; y: number; w: number; len: [number, number, number]; base: number }

// Geometry in a 420 x 520 box. A right hand, palm toward you: thumb on the left.
const SHAPES: Record<FingerId, FingerShape> = {
  thumb: { x: 112, y: 372, w: 50, len: [64, 54, 0], base: -46 },
  index: { x: 140, y: 270, w: 46, len: [74, 54, 46], base: -5 },
  middle: { x: 192, y: 262, w: 48, len: [82, 58, 48], base: -1 },
  ring: { x: 244, y: 266, w: 46, len: [74, 54, 44], base: 3 },
  pinky: { x: 292, y: 286, w: 40, len: [58, 42, 36], base: 8 },
}

/** How much each joint shortens when the finger folds (seen from the front). */
const FOLD: [number, number, number] = [0.52, 0.16, 0.1]

type Props = {
  gesture: Gesture
  /** The finger tied to the open section; its tip turns marigold. */
  activeFinger: FingerId
  /** Pointer over (or tap on) a finger. */
  onFinger: (f: FingerId) => void
  labels: Record<FingerId, string>
}

export function Hand({ gesture, activeFinger, onFinger, labels }: Props) {
  const { paused, reduced } = useMotion()
  const svg = useRef<SVGSVGElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const parts = useRef<Record<FingerId, { g: SVGGElement | null; segs: (SVGRectElement | null)[] }>>(
    Object.fromEntries(FINGERS.map((f) => [f, { g: null, segs: [] }])) as never,
  )
  const live = useRef({ gesture, paused, reduced })
  useEffect(() => {
    live.current = { gesture, paused, reduced }
  }, [gesture, paused, reduced])

  useEffect(() => {
    // Start as a loose fist, then open into the first gesture, finger by finger.
    const ext = FINGERS.map(() => new Spring(0.05, 190, 17))
    const spread = FINGERS.map(() => new Spring(0, 160, 18))
    const wrist = new Spring(-6, 120, 16)
    const tiltX = new Spring(0, 90, 14)
    const tiltY = new Spring(0, 90, 14)
    const born = performance.now()
    let pointer = { x: 0, y: 0 }

    const onMove = (e: PointerEvent) => {
      const r = stage.current?.getBoundingClientRect()
      if (!r) return
      pointer = {
        x: clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1.5, 1.5),
        y: clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1.5, 1.5),
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const { gesture: g, paused: p, reduced: r } = live.current
      const t = (now - born) / 1000
      const breathe = p ? 0 : Math.sin(t * 1.6)

      FINGERS.forEach((_f, i) => {
        // Stagger the opening on first show: thumb first, pinky last.
        const started = r || t > 0.35 + i * 0.09
        ext[i].target = started ? g.extend[i] : 0.05
        spread[i].target = (g.spread?.[i] ?? 0) + (p ? 0 : breathe * 0.8 * (i - 2))
        if (r) {
          ext[i].snap()
          spread[i].snap()
        } else {
          ext[i].step(dt)
          spread[i].step(dt)
        }
      })
      wrist.target = (g.wrist ?? 0) + (p ? 0 : breathe * 1.2)
      tiltY.target = p || r ? 0 : pointer.x * 9
      tiltX.target = p || r ? 0 : -pointer.y * 7
      for (const s of [wrist, tiltX, tiltY]) {
        if (r) s.snap()
        else s.step(dt)
      }

      FINGERS.forEach((f, i) => draw(f, ext[i].value, spread[i].value))
      if (svg.current) {
        svg.current.style.transform = `perspective(900px) rotateX(${tiltX.value.toFixed(2)}deg) rotateY(${tiltY.value.toFixed(2)}deg)`
        svg.current.querySelector<SVGGElement>('[data-wrist]')?.setAttribute('transform', `rotate(${wrist.value.toFixed(2)} 210 470)`)
      }
      raf = requestAnimationFrame(tick)
    }

    const draw = (f: FingerId, e: number, sp: number) => {
      const shape = SHAPES[f]
      const part = parts.current[f]
      const ev = clamp(e, -0.1, 1.15)
      // The thumb swings across the palm as it folds; fingers only fan.
      const angle = f === 'thumb' ? lerp(28, shape.base, ev) + sp : shape.base + sp
      part.g?.setAttribute('transform', `translate(${shape.x} ${shape.y}) rotate(${angle.toFixed(2)})`)
      let y = 0
      shape.len.forEach((L, j) => {
        const seg = part.segs[j]
        if (!seg || L === 0) return
        const fold = f === 'thumb' ? [0.75, 0.5, 1][j] : FOLD[j]
        const h = L * lerp(fold, 1, clamp(ev, 0, 1.1))
        const overlap = 10
        seg.setAttribute('y', (y - h).toFixed(2))
        seg.setAttribute('height', (h + overlap).toFixed(2))
        // Folded joints sit in shadow.
        seg.style.fill = `color-mix(in oklab, var(--white), var(--porcelain-3) ${Math.round((1 - clamp(ev, 0, 1)) * 85)}%)`
        y -= h
      })
      // Label sits just past the fingertip.
      part.g?.querySelector('[data-label]')?.setAttribute('transform', `translate(0 ${(y - 24).toFixed(2)}) rotate(${(-angle).toFixed(2)})`)
    }

    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <div ref={stage} className={styles.handStage} aria-hidden="true">
      <span className={styles.handShadow} />
      <svg ref={svg} className={styles.hand} viewBox="0 -40 420 580">
        <g data-wrist="">
          {/* Sleeve cuff */}
          <rect x="132" y="430" width="156" height="110" rx="26" className={styles.cuff} />
          <rect x="132" y="446" width="156" height="12" className={styles.cuffStripe} />
          {/* Fingers behind the palm edge so the knuckles tuck in */}
          {FINGERS.filter((f) => f !== 'thumb').map((f) => (
            <FingerView
              key={f}
              f={f}
              active={f === activeFinger}
              label={labels[f]}
              onFinger={onFinger}
              register={(g, segs) => (parts.current[f] = { g, segs })}
            />
          ))}
          <rect x="98" y="252" width="224" height="190" rx="44" className={styles.palm} />
          {/* Palm lines: three studs, a nod to building blocks */}
          {[170, 210, 250].map((x) => (
            <circle key={x} cx={x} cy={350} r="9" className={styles.stud} />
          ))}
          <FingerView
            f="thumb"
            active={activeFinger === 'thumb'}
            label={labels.thumb}
            onFinger={onFinger}
            register={(g, segs) => (parts.current.thumb = { g, segs })}
          />
        </g>
      </svg>
    </div>
  )
}

function FingerView({
  f,
  active,
  label,
  onFinger,
  register,
}: {
  f: FingerId
  active: boolean
  label: string
  onFinger: (f: FingerId) => void
  register: (g: SVGGElement | null, segs: (SVGRectElement | null)[]) => void
}) {
  const shape = SHAPES[f]
  const segs = useRef<(SVGRectElement | null)[]>([])
  const g = useRef<SVGGElement | null>(null)
  useEffect(() => {
    register(g.current, segs.current)
  })
  const lastSeg = shape.len.filter(Boolean).length - 1
  return (
    <g
      ref={g}
      className={styles.finger}
      data-active={active ? 'true' : 'false'}
      onPointerUp={(e) => {
        if (e.pointerType !== 'mouse' || e.button === 0) onFinger(f)
      }}
    >
      {shape.len.map((L, j) =>
        L ? (
          <rect
            key={j}
            ref={(el) => {
              segs.current[j] = el
            }}
            x={-shape.w / 2}
            y={-L}
            width={shape.w}
            height={L}
            rx={Math.min(16, shape.w / 2 - 4)}
            className={j === lastSeg ? styles.tip : styles.seg}
          />
        ) : null,
      )}
      <g data-label="">
        <g className={styles.label}>
          <rect x={-label.length * 4.6 - 14} y={-30} width={label.length * 9.2 + 28} height={30} rx={15} />
          <text x="0" y="-10" textAnchor="middle">
            {label}
          </text>
        </g>
      </g>
    </g>
  )
}
