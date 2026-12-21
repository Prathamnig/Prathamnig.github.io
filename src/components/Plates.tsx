import type { CraftId } from '../content/work'

/* Monochrome line plates, drawn like the diagrams in an old star atlas: one
   hairline weight, no fills, everything on a shared 160-unit grid. Every
   stroke has pathLength 1, so CSS can draw it on when the plate scrolls in.

   PlanetPlate is the hero's stand-in while the 3D planet loads (and its
   still replacement where WebGL isn't available). CraftPlate gives each
   craft its own small figure. */

const tau = Math.PI * 2

export function PlanetPlate({ className }: { className?: string }) {
  const lat = [-0.72, -0.42, -0.14, 0.14, 0.42, 0.72]
  const lon = [0.95, 0.72, 0.42, 0.12]
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <ellipse cx="0" cy="0" rx="92" ry="22" transform="rotate(-19)" pathLength={1} strokeDasharray="0.003 0.012" />
      <circle cx="0" cy="0" r="46" pathLength={1} />
      {lat.map((y) => {
        const r = 46 * Math.sqrt(1 - y * y)
        return <ellipse key={y} cx="0" cy={46 * y} rx={r} ry={r * 0.16} pathLength={1} opacity={0.55} />
      })}
      {lon.map((k) => (
        <ellipse key={k} cx="0" cy="0" rx={46 * k} ry="46" pathLength={1} opacity={0.4} transform="rotate(16)" />
      ))}
      <ellipse cx="0" cy="0" rx="74" ry="17" transform="rotate(-19)" pathLength={1} opacity={0.5} />
    </svg>
  )
}

export function CraftPlate({ craft, className }: { craft: CraftId; className?: string }) {
  return (
    <svg className={className} viewBox="-80 -80 160 160" aria-hidden="true" focusable="false">
      {craft === 'ui' && <Instrument />}
      {craft === 'game' && <Orbits />}
      {craft === 'vfx' && <Burst />}
      {craft === 'sfx' && <Pulsar />}
      {craft === 'video' && <Phases />}
      {craft === 'web' && <Globe />}
    </svg>
  )
}

/** Game UI: an instrument dial with a HUD panel, the screens players read. */
function Instrument() {
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * tau
    const r1 = i % 4 === 0 ? 48 : 52
    return `M${(Math.cos(a) * r1).toFixed(2)} ${(Math.sin(a) * r1).toFixed(2)}L${(Math.cos(a) * 56).toFixed(2)} ${(Math.sin(a) * 56).toFixed(2)}`
  }).join('')
  return (
    <>
      <circle r="62" pathLength={1} />
      <path d={ticks} pathLength={1} />
      <circle r="30" pathLength={1} />
      <path d="M-70 0H-36M36 0H70M0 -70V-36M0 36V70" pathLength={1} />
      <path d="M0 0L21 -21" pathLength={1} />
      <rect x="-26" y="40" width="52" height="16" rx="4" pathLength={1} />
      <circle r="2.5" pathLength={1} />
    </>
  )
}

/** Game design: the core loop as orbits, with bodies on their paths. */
function Orbits() {
  const body = (rx: number, ry: number, rot: number, t: number, r: number) => {
    const x = rx * Math.cos(t)
    const y = ry * Math.sin(t)
    const c = Math.cos((rot * Math.PI) / 180)
    const s = Math.sin((rot * Math.PI) / 180)
    return <circle cx={x * c - y * s} cy={x * s + y * c} r={r} pathLength={1} />
  }
  return (
    <>
      <ellipse rx="66" ry="26" transform="rotate(-18)" pathLength={1} />
      <ellipse rx="44" ry="62" transform="rotate(28)" pathLength={1} />
      <ellipse rx="26" ry="38" transform="rotate(-50)" pathLength={1} strokeDasharray="0.01 0.02" />
      <circle r="9" pathLength={1} />
      {body(66, 26, -18, 0.7, 5)}
      {body(44, 62, 28, 3.6, 4)}
      {body(26, 38, -50, 5.2, 3)}
    </>
  )
}

/** VFX: a burst, rays of uneven length around a small ring. */
function Burst() {
  const rays = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * tau + 0.05
    const len = 30 + ((i * 37) % 11) * 3.4 + (i % 3 === 0 ? 14 : 0)
    return `M${(Math.cos(a) * 18).toFixed(2)} ${(Math.sin(a) * 18).toFixed(2)}L${(Math.cos(a) * len).toFixed(2)} ${(Math.sin(a) * len).toFixed(2)}`
  }).join('')
  return (
    <>
      <circle r="11" pathLength={1} />
      <path d={rays} pathLength={1} />
      <circle r="70" pathLength={1} strokeDasharray="0.004 0.016" />
    </>
  )
}

/** SFX: a pulsar, sound leaving a point in widening arcs. */
function Pulsar() {
  const arcs = [16, 28, 40, 52, 64].map((r, i) => {
    const a = 0.62 - i * 0.04
    const x = (Math.cos(a) * r).toFixed(2)
    const y = (Math.sin(a) * r).toFixed(2)
    return `M${x} ${-y}A${r} ${r} 0 0 1 ${x} ${y}M${-x} ${y}A${r} ${r} 0 0 1 ${-x} ${-y}`
  }).join('')
  const wave = Array.from({ length: 41 }, (_, i) => {
    const x = -72 + i * 3.6
    const y = Math.sin(i * 0.9) * (6 + Math.abs(20 - i) * 0.1) * (i % 2 ? 1 : 0.4)
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${(68 + y * 0.3).toFixed(1)}`
  }).join('')
  return (
    <>
      <circle r="5" pathLength={1} />
      <path d={arcs} pathLength={1} />
      <path d={wave} pathLength={1} opacity={0.6} />
    </>
  )
}

/** Video editing: frames over time, drawn as the phases of a moon. */
function Phases() {
  const phase = [0, 0.35, 0.7, 1.05, 1.4]
  return (
    <>
      <path d="M-72 44 Q0 -6 72 44" pathLength={1} strokeDasharray="0.006 0.014" />
      {phase.map((k, i) => {
        const cx = -56 + i * 28
        const cy = 30 - Math.sin((i / 4) * Math.PI) * 26
        const r = 11
        // Terminator: half an ellipse whose width follows the phase.
        const w = Math.cos(k * Math.PI * 0.72) * r
        return (
          <g key={i} transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)})`}>
            <circle r={r} pathLength={1} />
            <path d={`M0 ${-r}A${Math.abs(w).toFixed(2)} ${r} 0 0 ${w > 0 ? 1 : 0} 0 ${r}`} pathLength={1} />
          </g>
        )
      })}
      <rect x="-66" y="-58" width="132" height="22" rx="3" pathLength={1} opacity={0.6} />
      <path d="M-44 -58V-36M-22 -58V-36M0 -58V-36M22 -58V-36M44 -58V-36" pathLength={1} opacity={0.6} />
    </>
  )
}

/** Websites: a wireframe globe. */
function Globe() {
  const r = 60
  return (
    <>
      <circle r={r} pathLength={1} />
      {[0.78, 0.48, 0.18].map((k) => (
        <ellipse key={k} rx={r * k} ry={r} pathLength={1} />
      ))}
      <path d={`M0 ${-r}V${r}`} pathLength={1} />
      {[-0.66, -0.33, 0, 0.33, 0.66].map((y) => {
        const w = r * Math.sqrt(1 - y * y)
        return <ellipse key={y} cy={r * y} rx={w} ry={w * 0.1} pathLength={1} />
      })}
      <ellipse rx="76" ry="14" transform="rotate(-14)" pathLength={1} strokeDasharray="0.006 0.014" />
    </>
  )
}
