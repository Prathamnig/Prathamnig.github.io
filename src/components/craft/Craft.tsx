import { useState } from 'react'
import { crafts, work, type CraftId } from '../../content/work'
import { profile } from '../../content/profile'
import { useReveal } from '../../lib/reveal'
import { useScrollZoom } from '../../lib/useScrollZoom'
import { WorkPanel } from './WorkPanel'
import styles from './Craft.module.css'

const CRAFT_DETAILS: Record<
  CraftId,
  { year: string; headline: string; summary: string; highlights: string[]; icon: string }
> = {
  ui: {
    year: '2022',
    headline: 'UI / UX DESIGNER',
    summary: 'Tactile Roblox HUDs, shop menus, inventory grids, and Apple-inspired glass interfaces.',
    highlights: ['Figma prototypes & design systems', 'Responsive Roblox Studio UI scaling', 'Micro-interactions & tweened states'],
    icon: 'M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Zm4 14h8M12 17v2',
  },
  vfx: {
    year: '2023',
    headline: 'VFX ARTIST',
    summary: 'Custom particle emitters, stylized shaders, stage lighting, and combat impact polish.',
    highlights: ['ParticleEmitter & Beam choreography', 'Blender meshes & flipbook textures', '60fps-safe optimization'],
    icon: 'M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83',
  },
  sfx: {
    year: '2024',
    headline: 'SFX DESIGNER',
    summary: 'Punchy UI clicks, spatial audio cues, and feedback layers that make every action feel alive.',
    highlights: ['Crisp UI hover & confirm cues', 'Layered spatial game effects', 'Clean mixing & volume curves'],
    icon: 'M11 5 6 9H2v6h4l5 4V5Zm4.54 3.46a5 5 0 0 1 0 7.07m2.83-9.9a9 9 0 0 1 0 12.73',
  },
  video: {
    year: '2024',
    headline: 'VIDEO EDITOR',
    summary: 'High-retention game trailers, beat-synced reels, and promotional motion graphics.',
    highlights: ['2+ years editing experience', 'DaVinci Resolve & Premiere Pro', 'Trailer pacing & sound sync'],
    icon: 'm15 10 4.55-2.28A1 1 0 0 1 21 8.62v6.76a1 1 0 0 1-1.45.9L15 14v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3Z',
  },
  web: {
    year: '2025',
    headline: 'WEB DEVELOPER',
    summary: 'Fast, interactive websites, 3D WebGL experiences, and custom developer portfolios.',
    highlights: ['React, TypeScript & Three.js', 'Custom GLSL shaders', '1+ year building for the web'],
    icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-9.5 10h19M12 2a14.5 14.5 0 0 1 0 20M12 2a14.5 14.5 0 0 0 0 20',
  },
}

/** Play a subtle synthesized UI/SFX tone using Web Audio API when user clicks a pad. */
function playSynthCue(freq: number, type: OscillatorType, dur: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(freq * 1.4, ctx.currentTime + dur)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + dur)
  } catch {
    // Ignore if audio context is blocked
  }
}

export function Craft() {
  const [selected, setSelected] = useState<CraftId>('ui')
  const [openWork, setOpenWork] = useState<CraftId | null>(null)
  const counts = new Map(crafts.map((c) => [c.id, work.filter((w) => w.craft === c.id).length]))
  const openCraft = crafts.find((c) => c.id === openWork)
  const head = useReveal<HTMLDivElement>()
  const strip = useReveal<HTMLUListElement>()
  const tools = useReveal<HTMLDivElement>()
  const zoom = useScrollZoom<HTMLElement>(0.95, 1)

  const activeDetail = CRAFT_DETAILS[selected]

  return (
    <section id="craft" ref={zoom} className={`layer ${styles.section}`} aria-labelledby="craft-title" data-scroll-zoom>
      <div className="page">
        <div ref={head} className={styles.header} data-reveal>
          <p className={styles.eyebrow}>
            <span className={styles.dot} aria-hidden="true" />
            Disciplines · 2022 — 2026
          </p>
          <h2 id="craft-title" className={styles.title}>
            {profile.craft.heading}
          </h2>
        </div>

        {/* Kinetic Horizontal Discipline Strip (inspired by editorial timelines) */}
        <ul ref={strip} className={styles.strip} data-reveal>
          {crafts.map((c, idx) => {
            const detail = CRAFT_DETAILS[c.id]
            const isSelected = selected === c.id
            const count = counts.get(c.id) ?? 0
            return (
              <li key={c.id} className={styles.cardItem}>
                <button
                  type="button"
                  className={styles.card}
                  data-selected={isSelected ? 'true' : 'false'}
                  onClick={() => {
                    setSelected(c.id)
                    if (count > 0) setOpenWork(c.id)
                  }}
                >
                  <span className={styles.watermarkYear} aria-hidden="true">
                    {detail.year}
                  </span>
                  <div className={styles.cardTop}>
                    <span className={styles.cardIndex}>{String(idx + 1).padStart(2, '0')}</span>
                    <svg
                      className={styles.cardIcon}
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={detail.icon} />
                    </svg>
                  </div>
                  <h3 className={styles.cardHeadline}>{detail.headline}</h3>
                  <p className={styles.cardSummary}>{detail.summary}</p>
                  <ul className={styles.cardBullets}>
                    {detail.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </button>
              </li>
            )
          })}
        </ul>

        {/* Interactive Studio Console for the Selected Craft */}
        <div className={styles.console}>
          <div className={styles.consoleInfo}>
            <span className={styles.consoleTag}>Active Discipline · {activeDetail.year}</span>
            <h3 className={styles.consoleTitle}>{activeDetail.headline}</h3>
            <p className={styles.consoleDesc}>{activeDetail.summary}</p>
          </div>
          <div className={styles.consoleInteractive}>
            {selected === 'sfx' ? (
              <div className={styles.sfxPads}>
                <button type="button" className={styles.padBtn} onClick={() => playSynthCue(520, 'sine', 0.14)}>
                  UI Confirm
                </button>
                <button type="button" className={styles.padBtn} onClick={() => playSynthCue(780, 'triangle', 0.12)}>
                  Hover Ping
                </button>
                <button type="button" className={styles.padBtn} onClick={() => playSynthCue(240, 'sawtooth', 0.22)}>
                  Impact Cue
                </button>
              </div>
            ) : (
              <div className={styles.consoleStats}>
                {activeDetail.highlights.map((h) => (
                  <span key={h} className={styles.consoleChip}>
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {openCraft && (
          <WorkPanel
            id="work-panel"
            title={openCraft.name}
            items={work.filter((w) => w.craft === openCraft.id)}
            onClose={() => setOpenWork(null)}
          />
        )}

        {profile.tools.length > 0 && (
          <div ref={tools} className={styles.tools} data-reveal>
            <h3 className={styles.toolsTitle}>Stack &amp; Tools</h3>
            <ul className={styles.toolList}>
              {profile.tools.map((t, i) => (
                <li key={t.name}>
                  <span className={styles.toolIndex}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={styles.toolName}>{t.name}</span>
                  <span className={styles.toolUse}>{t.use}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
