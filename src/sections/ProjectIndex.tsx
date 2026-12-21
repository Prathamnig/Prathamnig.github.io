import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { HoldToConfirm } from '../components/ui/HoldToConfirm'
import { LiquidHeart } from '../components/ui/LiquidHeart'
import { SkeletonImage } from '../components/ui/SkeletonImage'
import { TabPills, type Tab } from '../components/ui/TabPills'
import ui from '../components/ui/ui.module.css'
import { games } from '../content/games'
import { profile } from '../content/profile'
import { asset } from '../lib/media'
import { formatMonth, projects, statsUpdated, type Project } from '../lib/projects'
import { shortlist, useShortlist } from '../lib/shortlist'
import { useSite } from '../lib/site'
import { play } from '../lib/sound'
import { SectionHead } from './SectionHead'
import styles from './sections.module.css'

/* Every project as an index. Filter with the tabs; hover a row (mouse) to
   see its picture float beside the pointer, leaning with how fast you move;
   heart rows to build a shortlist, copy it, paste it to Pratham. */

const mine = new Set(games.filter((g) => g.ownedByMe).map((g) => `game-${g.placeId}`))

type Filter = 'all' | 'mine' | 'group' | 'web' | 'shortlist'

const year = (p: Project) => (p.created ? new Date(p.created).getFullYear() : null)
const genreOf = (p: Project) => p.summary.match(/listed under (.+?)\./)?.[1] ?? (p.kind === 'web' ? 'Website' : 'Roblox')

export function ProjectIndex() {
  const { openProject } = useSite()
  const saved = useShortlist()
  const [filter, setFilter] = useState<Filter>('all')

  const groups = useMemo(
    () => ({
      all: projects,
      mine: projects.filter((p) => mine.has(p.id)),
      group: projects.filter((p) => p.kind === 'game' && !mine.has(p.id)),
      web: projects.filter((p) => p.kind === 'web'),
    }),
    [],
  )
  const shown = filter === 'shortlist' ? projects.filter((p) => saved.includes(p.id)) : groups[filter]

  const tabs: Tab[] = [
    { id: 'all', label: 'All', count: groups.all.length },
    { id: 'mine', label: 'My games', count: groups.mine.length },
    { id: 'group', label: 'Group games', count: groups.group.length },
    { id: 'web', label: 'Websites', count: groups.web.length },
    { id: 'shortlist', label: 'Shortlist', count: saved.length },
  ]

  return (
    <section id="index" className={styles.section} data-chapter="dark" aria-labelledby="index-title">
      <div className="page">
        <SectionHead
          id="index"
          title="Every project"
          aside={<TabPills tabs={tabs} value={filter} onChange={(id) => setFilter(id as Filter)} label="Show projects" controls="project-list" />}
        />

        <div id="project-list" role="tabpanel" aria-labelledby={`tab-${filter}`} className={styles.indexPanel}>
          {shown.length > 0 ? (
            <Rows key={filter} items={shown} onOpen={openProject} />
          ) : (
            <p className={styles.empty}>
              Nothing on your shortlist yet. Press the heart on any project to add it, then copy the list and send it to me.
            </p>
          )}
        </div>

        <ShortlistBar ids={saved} />

        <p className={styles.footnote}>
          {profile.projects.footnote}
          {statsUpdated && ` Numbers from Roblox, updated ${formatMonth(statsUpdated)}.`}
        </p>
      </div>
    </section>
  )
}

function Rows({ items, onOpen }: { items: Project[]; onOpen: (id: string) => void }) {
  const list = useRef<HTMLUListElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  // The preview's pictures load the first time the list is hovered.
  const [warm, setWarm] = useState(false)
  const [fine] = useState(() => matchMedia('(hover: hover) and (pointer: fine)').matches)

  // Velocity tilt: the preview follows the pointer on a spring and leans in
  // the direction of travel, harder the faster you move, then rights itself.
  useEffect(() => {
    const el = preview.current
    const ul = list.current
    if (!el || !ul || !fine) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, rot: 0, rv: 0, show: 0, sv: 0, st: 0 }
    let raf = 0
    let last = 0
    let lastX = 0
    let lastT = 0
    let velocity = 0
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016)
      last = now
      const k = 180
      const d = 2 * Math.sqrt(k) * 0.9
      s.vx += (-k * (s.x - s.tx) - d * s.vx) * dt
      s.vy += (-k * (s.y - s.ty) - d * s.vy) * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      // Lean from the spring's own speed (smooth), capped at 14 degrees.
      velocity *= Math.exp(-dt * 6)
      const target = Math.max(-14, Math.min(14, s.vx * 0.022 + velocity * 0.004))
      s.rv += (-240 * (s.rot - target) - 22 * s.rv) * dt
      s.rot += s.rv * dt
      s.sv += (-300 * (s.show - s.st) - 30 * s.sv) * dt
      s.show += s.sv * dt
      el.style.translate = `${s.x.toFixed(1)}px ${s.y.toFixed(1)}px`
      el.style.rotate = reduced ? '0deg' : `${s.rot.toFixed(2)}deg`
      el.style.scale = Math.max(0, s.show).toFixed(3)
      el.style.opacity = Math.min(1, Math.max(0, s.show * 1.4)).toFixed(3)
      const still =
        Math.abs(s.x - s.tx) < 0.1 && Math.abs(s.vx) < 0.1 && Math.abs(s.rot) < 0.05 && Math.abs(s.rv) < 0.05 && Math.abs(s.show - s.st) < 0.002 && Math.abs(s.sv) < 0.01
      raf = still ? 0 : requestAnimationFrame(step)
    }
    const kick = () => {
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(step)
      }
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      const now = performance.now()
      if (lastT) velocity = ((e.clientX - lastX) / Math.max(1, now - lastT)) * 1000 * 0.5 + velocity * 0.5
      lastX = e.clientX
      lastT = now
      s.tx = e.clientX + 28
      s.ty = e.clientY - 120
      if (s.show < 0.01 && s.st === 1) {
        // First appearance: start where the pointer is, not where it was.
        s.x = s.tx
        s.y = s.ty
      }
      kick()
    }
    const onEnter = () => {
      s.st = 1
      kick()
    }
    const onLeave = () => {
      s.st = 0
      setHovered(null)
      kick()
    }
    ul.addEventListener('pointermove', onMove)
    ul.addEventListener('pointerenter', onEnter)
    ul.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      ul.removeEventListener('pointermove', onMove)
      ul.removeEventListener('pointerenter', onEnter)
      ul.removeEventListener('pointerleave', onLeave)
    }
  }, [fine])

  return (
    <>
      <ul ref={list} className={styles.rows} data-hovering={hovered ? 'true' : 'false'}>
        {items.map((p, i) => (
          <li
            key={p.id}
            className={styles.row}
            data-reveal=""
            style={{ '--i': Math.min(i, 8) } as CSSProperties}
            onPointerEnter={(e) => {
              if (e.pointerType === 'touch') return
              setWarm(true)
              setHovered(p.id)
            }}
            data-active={hovered === p.id ? 'true' : 'false'}
          >
            <button type="button" className={styles.rowMain} onClick={() => onOpen(p.id)} aria-haspopup="dialog">
              <span className={styles.rowThumb} aria-hidden="true">
                <SkeletonImage project={p} decorative />
              </span>
              <span className={styles.rowTitle}>{p.title}</span>
              <span className={styles.rowMeta}>{p.role ?? (p.kind === 'web' ? 'Built by me' : '')}</span>
              <span className={styles.rowMeta}>{genreOf(p)}</span>
              <span className={styles.rowNum}>
                {p.facts.find((f) => f.label === 'Visits')?.value ?? ''}
                {p.facts.some((f) => f.label === 'Visits') && <span className="visually-hidden"> visits</span>}
              </span>
              <span className={styles.rowNum}>{year(p) ?? p.status ?? ''}</span>
            </button>
            <LiquidHeart id={p.id} title={p.title} />
          </li>
        ))}
      </ul>
      {fine && (
        <div ref={preview} data-warm={warm ? 'true' : 'false'} className={styles.preview} aria-hidden="true">
          {items.map((p) =>
            p.image && warm ? (
              <img
                key={p.id}
                src={asset(p.image)}
                alt=""
                decoding="async"
                data-on={hovered === p.id ? 'true' : 'false'}
              />
            ) : p.image ? null : (
              <span key={p.id} className={styles.previewPoster} data-on={hovered === p.id ? 'true' : 'false'}>
                {p.title}
              </span>
            ),
          )}
        </div>
      )}
    </>
  )
}

function ShortlistBar({ ids }: { ids: readonly string[] }) {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef(0)
  const items = projects.filter((p) => ids.includes(p.id))

  const text = [
    `Hi ${profile.name}, these caught my eye on your site:`,
    ...items.map((p) => `- ${p.title}: ${p.links[0]?.url ?? profile.siteUrl}`),
  ].join('\n')

  const copy = async () => {
    window.clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(text)
      setCopied('copied')
      play('success')
    } catch {
      setCopied('failed')
    }
    timer.current = window.setTimeout(() => setCopied('idle'), 3800)
  }

  const empty = items.length === 0
  return (
    <div className={styles.shortlistBar} data-empty={empty ? 'true' : 'false'}>
      <p className={styles.shortlistText}>
        {empty
          ? 'Your shortlist lives only in this browser.'
          : `${items.length} on your shortlist. Copy it and paste it to me on Discord.`}
      </p>
      <div className={styles.shortlistActions}>
        <button type="button" className={ui.btn} onClick={copy} disabled={empty} data-status={copied}>
          {copied === 'copied' ? 'Copied' : 'Copy shortlist'}
        </button>
        <HoldToConfirm label="Hold to clear" doneLabel="Shortlist cleared" onConfirm={() => shortlist.clear()} disabled={empty} />
      </div>
      <span className="visually-hidden" role="status">
        {copied === 'copied' && 'Shortlist copied. Paste it into a message.'}
        {copied === 'failed' && "Couldn't copy. Your browser blocked the clipboard."}
      </span>
    </div>
  )
}
