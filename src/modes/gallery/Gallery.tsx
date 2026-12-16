import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DetailSheet, useDetail, type Detail } from '../../components/DetailSheet'
import { ProjectThumb } from '../../components/content/ProjectThumb'
import { Marigold } from '../../components/Marigold'
import { profile } from '../../content/profile'
import { crafts } from '../../content/work'
import { hashFor } from '../../lib/modes'
import { useMotion } from '../../lib/motion'
import { projects, type Project } from '../../lib/projects'
import { mod, Spring } from '../../lib/spring'
import styles from './Gallery.module.css'

/* ------------------------------------------------------------------------
   Infinite gallery

   The wall is a block of COLS columns. Each column is a "strip" of tiles
   that repeats vertically with its own height, and the whole block repeats
   horizontally, so you can drag forever in any direction with no seams.
   Columns move at slightly different vertical speeds for depth.

   Positions are written straight to the DOM each frame (no React renders),
   so dragging stays at the display's refresh rate.
   ------------------------------------------------------------------------ */

const COLS = 6
const GAP = 18

type Tile =
  | { kind: 'name' }
  | { kind: 'project'; project: Project }
  | { kind: 'figure'; figure: string; text: string }
  | { kind: 'craft'; name: string; text: string }
  | { kind: 'open'; detail: Detail; title: string; text: string }

/** Height of each tile for a column width (projects: 16:9 picture plus a caption). */
const heightFor: Record<Tile['kind'], (cw: number) => number> = {
  name: (cw) => cw * 0.95,
  project: (cw) => (cw * 9) / 16 + 62,
  figure: (cw) => cw * 0.78,
  craft: (cw) => cw * 0.62,
  open: (cw) => cw * 0.7,
}

function buildTiles(): Tile[] {
  const extras: Tile[] = [
    { kind: 'open', detail: { kind: 'about' }, title: profile.about.heading, text: profile.about.lead },
    ...profile.figures.map<Tile>((f) => ({ kind: 'figure', ...f })),
    { kind: 'open', detail: { kind: 'experience' }, title: profile.experience.heading, text: profile.experience.intro },
    ...crafts.map<Tile>((c) => ({ kind: 'craft', name: c.name, text: c.text })),
    { kind: 'open', detail: { kind: 'contact' }, title: profile.contact.heading, text: profile.contact.intro },
  ]
  // Weave projects and the rest together so no column is all one kind.
  const out: Tile[] = [{ kind: 'name' }]
  const ps = projects.map<Tile>((p) => ({ kind: 'project', project: p }))
  while (ps.length || extras.length) {
    if (ps.length) out.push(ps.shift()!)
    if (extras.length) out.push(extras.shift()!)
    if (ps.length && out.length % 3 === 0) out.push(ps.shift()!)
  }
  return out
}

type Column = { tiles: { tile: Tile; y: number; h: number }[]; height: number }

function layout(tiles: Tile[], cw: number): Column[] {
  const cols: Column[] = Array.from({ length: COLS }, () => ({ tiles: [], height: 0 }))
  for (const tile of tiles) {
    // Shortest column next, so heights stay even.
    const c = cols.reduce((best, col) => (col.height < best.height ? col : best), cols[0])
    const h = Math.round(heightFor[tile.kind](cw))
    c.tiles.push({ tile, y: c.height, h })
    c.height += h + GAP
  }
  return cols
}

function useViewport() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    let t = 0
    const on = () => {
      clearTimeout(t)
      t = window.setTimeout(() => setSize({ w: window.innerWidth, h: window.innerHeight }), 120)
    }
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

export default function Gallery() {
  const { paused, reduced } = useMotion()
  const { detail, open, show, close } = useDetail()
  const vp = useViewport()
  const cw = Math.round(Math.min(320, Math.max(178, vp.w * (vp.w < 640 ? 0.52 : 0.23))))
  const colW = cw + GAP
  const W = COLS * colW
  const tiles = useMemo(() => buildTiles(), [])
  const cols = useMemo(() => layout(tiles, cw), [tiles, cw])
  const cx = Math.ceil(vp.w / W) + 1
  const cy = cols.map((c) => Math.ceil(vp.h / c.height) + 1)

  const root = useRef<HTMLDivElement>(null)
  const wall = useRef<HTMLDivElement>(null)
  const strips = useRef<(HTMLDivElement | null)[]>([])
  const [hinted, setHinted] = useState(false)
  const motion = useRef({ paused, reduced })
  useEffect(() => {
    motion.current = { paused, reduced }
  }, [paused, reduced])

  // Movement state lives in a ref: it changes every frame.
  const s = useRef({
    ox: -colW * 0.6,
    oy: -40,
    vx: 0,
    vy: 0,
    dragging: false,
    lastInput: 0,
    glide: null as null | { x: number; y: number },
    scale: new Spring(1, 260, 26),
  })

  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])

  // The frame loop.
  useLayoutEffect(() => {
    const st = s.current
    let raf = 0
    let last = performance.now()
    const speeds = Array.from({ length: COLS }, (_, c) => 1 + ((c % 3) - 1) * 0.07)

    const place = () => {
      let k = 0
      for (let c = 0; c < COLS; c++) {
        const Hc = cols[c].height
        for (let i = 0; i < cx; i++) {
          const x = mod(c * colW + i * W + st.ox + colW, cx * W) - colW
          for (let j = 0; j < cy[c]; j++) {
            const y = mod(j * Hc + st.oy * speeds[c] + Hc, cy[c] * Hc) - Hc
            const el = strips.current[k++]
            if (!el) continue
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
            // -1 at the left edge, 1 at the right: drives image parallax.
            el.style.setProperty('--px', (((x + cw / 2) / vp.w) * 2 - 1).toFixed(3))
          }
        }
      }
      if (wall.current) wall.current.style.scale = st.scale.value.toFixed(4)
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const { paused: p, reduced: r } = motion.current
      if (st.glide) {
        // Smoothly bring a focused tile to the middle.
        const k = r ? 1 : 1 - Math.exp(-dt * 9)
        st.ox += (st.glide.x - st.ox) * k
        st.oy += (st.glide.y - st.oy) * k
        st.vx = st.vy = 0
        if (Math.abs(st.glide.x - st.ox) < 0.5 && Math.abs(st.glide.y - st.oy) < 0.5) st.glide = null
      } else if (!st.dragging) {
        // Inertia after a fling, then a slow drift once things are quiet.
        const friction = Math.exp(-dt * 3.2)
        st.vx *= friction
        st.vy *= friction
        const idle = now - st.lastInput > 1800
        if (idle && !p) {
          const k = 1 - Math.exp(-dt * 0.8)
          st.vx += (-16 - st.vx) * k
          st.vy += (-24 - st.vy) * k
        }
        st.ox += st.vx * dt
        st.oy += st.vy * dt
      }
      st.scale.target = st.dragging && !r ? 0.965 : 1
      if (r) st.scale.snap()
      else st.scale.step(dt)
      place()
      raf = requestAnimationFrame(tick)
    }
    place()
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [cols, cx, cy, colW, W, cw, vp.w])

  // Pointer, wheel and keyboard input.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const st = s.current
    let start: { x: number; y: number; id: number } | null = null
    let prev = { x: 0, y: 0, t: 0 }
    let moved = false

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      start = { x: e.clientX, y: e.clientY, id: e.pointerId }
      prev = { x: e.clientX, y: e.clientY, t: performance.now() }
      moved = false
      st.glide = null
      st.vx = st.vy = 0
      st.lastInput = performance.now()
    }
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const dx = e.clientX - prev.x
      const dy = e.clientY - prev.y
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
        moved = true
        st.dragging = true
        el.setPointerCapture(e.pointerId)
        el.dataset.dragging = 'true'
        setHinted(true)
      }
      if (!moved) return
      const now = performance.now()
      const dt = Math.max(1, now - prev.t) / 1000
      st.ox += dx
      st.oy += dy
      // Smoothed release velocity for the fling.
      st.vx = st.vx * 0.6 + (dx / dt) * 0.4
      st.vy = st.vy * 0.6 + (dy / dt) * 0.4
      prev = { x: e.clientX, y: e.clientY, t: now }
      st.lastInput = now
    }
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      start = null
      st.dragging = false
      delete el.dataset.dragging
      st.lastInput = performance.now()
      // A pause before letting go means no fling.
      if (performance.now() - prev.t > 90) st.vx = st.vy = 0
    }
    // A drag that ends on a tile must not open it.
    const click = (e: MouseEvent) => {
      if (moved) {
        e.stopPropagation()
        e.preventDefault()
        moved = false
      }
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      st.glide = null
      const f = e.deltaMode === 1 ? 32 : 1
      st.ox -= (e.shiftKey ? e.deltaY : e.deltaX) * f
      st.oy -= (e.shiftKey ? 0 : e.deltaY) * f
      st.vx = st.vy = 0
      st.lastInput = performance.now()
      setHinted(true)
    }
    const key = (e: KeyboardEvent) => {
      const step = e.shiftKey ? 480 : 200
      const d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key]
      if (!d) return
      e.preventDefault()
      const from = st.glide ?? { x: st.ox, y: st.oy }
      st.glide = { x: from.x + d[0], y: from.y + d[1] }
      st.lastInput = performance.now()
      setHinted(true)
    }
    // Focus can make the browser scroll this fixed box; keep it at zero.
    const noScroll = () => {
      el.scrollTop = 0
      el.scrollLeft = 0
    }

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('keydown', key)
    el.addEventListener('scroll', noScroll)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('keydown', key)
      el.removeEventListener('scroll', noScroll)
    }
  }, [])

  // Keyboard focus on a tile glides it to the middle of the screen.
  const onFocusTile = (e: React.FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.matches(':focus-visible')) return
    const r = e.currentTarget.getBoundingClientRect()
    const st = s.current
    const dx = vp.w / 2 - (r.left + r.width / 2)
    const dy = vp.h / 2 - (r.top + r.height / 2)
    const col = Number(e.currentTarget.dataset.col ?? 0)
    const speed = 1 + ((col % 3) - 1) * 0.07
    st.glide = { x: st.ox + dx, y: st.oy + dy / speed }
    st.lastInput = performance.now()
  }

  // Render each column strip cx * cy times. Only the first copy is
  // interactive; the copies are hidden from assistive tech and focus.
  let k = 0
  const stripEls: React.ReactNode[] = []
  cols.forEach((col, c) => {
    for (let i = 0; i < cx; i++) {
      for (let j = 0; j < cy[c]; j++) {
        const primary = i === 0 && j === 0
        const idx = k++
        stripEls.push(
          <div
            key={`${c}-${i}-${j}`}
            ref={(el) => {
              strips.current[idx] = el
            }}
            className={styles.strip}
            style={{ width: cw, height: col.height }}
            aria-hidden={primary ? undefined : true}
            inert={!primary}
          >
            {col.tiles.map(({ tile, y, h }, t) => (
              <TileView
                key={t}
                tile={tile}
                y={y}
                h={h}
                col={c}
                eager={primary && y < vp.h}
                onOpen={show}
                onFocus={primary ? onFocusTile : undefined}
              />
            ))}
          </div>,
        )
      }
    }
  })

  return (
    <main id="main" className={styles.gallery}>
      <header className={styles.top}>
        <h1 ref={title} tabIndex={-1} className={styles.brand}>
          <Marigold size={22} />
          <span>{profile.name}</span>
          <span className="visually-hidden">: games and work, infinite gallery</span>
        </h1>
        <div className={styles.actions}>
          <button type="button" className={styles.chip} onClick={() => show({ kind: 'about' })}>
            About
          </button>
          <button type="button" className={styles.chip} onClick={() => show({ kind: 'contact' })}>
            Contact
          </button>
          <a className={`${styles.chip} ${styles.chipQuiet}`} href={hashFor('classic')}>
            Show as a list
          </a>
        </div>
      </header>

      <div
        ref={root}
        className={styles.viewport}
        tabIndex={0}
        role="region"
        aria-label="Gallery. Drag, scroll or use the arrow keys to move. Tab through the tiles to open them."
      >
        <div ref={wall} className={styles.wall}>
          {stripEls}
        </div>
      </div>

      <p className={styles.hint} data-hidden={hinted ? 'true' : 'false'} aria-hidden="true">
        Drag, scroll or use arrow keys
      </p>

      <DetailSheet detail={detail} open={open} onClose={close} />
    </main>
  )
}

function TileView({
  tile,
  y,
  h,
  col,
  eager,
  onOpen,
  onFocus,
}: {
  tile: Tile
  y: number
  h: number
  col: number
  eager: boolean
  onOpen: (d: Detail) => void
  onFocus?: (e: React.FocusEvent<HTMLElement>) => void
}) {
  const style = { top: y, height: h }
  switch (tile.kind) {
    case 'name':
      return (
        <div className={`${styles.tile} ${styles.nameTile}`} style={style}>
          <p className={styles.bigName}>{profile.name}</p>
          <p className={styles.nameLine}>{profile.intro}</p>
        </div>
      )
    case 'project': {
      const p = tile.project
      return (
        <button
          type="button"
          className={`${styles.tile} ${styles.projectTile}`}
          style={style}
          data-col={col}
          onClick={() => onOpen({ kind: 'project', id: p.id })}
          onFocus={onFocus}
        >
          <ProjectThumb project={p} eager={eager} decorative className={styles.thumb} />
          <span className={styles.caption}>
            <span className={styles.captionTitle}>{p.title}</span>
            <span className={styles.captionMeta}>{p.kind === 'web' ? 'Website' : (p.role ?? 'Roblox game')}</span>
          </span>
        </button>
      )
    }
    case 'figure':
      return (
        <div className={`${styles.tile} ${styles.figureTile}`} style={style}>
          <p className={styles.figure}>{tile.figure}</p>
          <p className={styles.figureText}>{tile.text}</p>
        </div>
      )
    case 'craft':
      return (
        <div className={`${styles.tile} ${styles.craftTile}`} style={style}>
          <p className={styles.craftName}>{tile.name}</p>
          <p className={styles.craftText}>{tile.text}</p>
        </div>
      )
    case 'open':
      return (
        <button
          type="button"
          className={`${styles.tile} ${styles.openTile}`}
          style={style}
          data-col={col}
          onClick={() => onOpen(tile.detail)}
          onFocus={onFocus}
        >
          <span className={styles.openTitle}>{tile.title}</span>
          <span className={styles.openText}>{tile.text}</span>
          <span className={styles.openCta}>Open</span>
        </button>
      )
  }
}
