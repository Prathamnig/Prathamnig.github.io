import { useRef, useState, type CSSProperties } from 'react'
import { BrandIcon } from '../components/BrandIcon'
import { Magnetic } from '../components/ui/Magnetic'
import { ToggleSquash } from '../components/ui/ToggleSquash'
import ui from '../components/ui/ui.module.css'
import { links } from '../content/links'
import { profile } from '../content/profile'
import { useMotion } from '../lib/motion'
import { scrollToTarget } from '../lib/smoothScroll'
import { play, useSound } from '../lib/sound'
import styles from './sections.module.css'

/* Contact: back into space. A huge "Say hi" over a planet's horizon that
   rises as you arrive, the Discord ID with a copy button, and every account
   as a big row. The footer carries the sound and motion switches too. */
export function Contact() {
  const { contact, commissions } = profile
  const discord = links.find((l) => l.name === 'Discord')
  const [sound, setSound] = useSound()
  const { paused, setPaused } = useMotion()

  return (
    <section id="contact" className={`${styles.section} ${styles.contact}`} data-chapter="dark" aria-labelledby="contact-title">
      <svg className={styles.horizon} viewBox="0 0 1600 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true" data-depth="-0.12">
        <ellipse cx="800" cy="1500" rx="1500" ry="1300" pathLength={1} />
        {[1220, 1080, 920, 740].map((ry, i) => (
          <ellipse key={ry} cx="800" cy="1500" rx={1500 - i * 30} ry={ry} pathLength={1} opacity={0.35 - i * 0.06} />
        ))}
        {[0.62, 0.32].map((k) => (
          <ellipse key={k} cx="800" cy="1500" rx={k * 1500} ry="1300" pathLength={1} opacity={0.3} />
        ))}
      </svg>

      <div className={`page ${styles.contactInner}`}>
        <h2 id="contact-title" className={styles.sayHi} data-lines="" tabIndex={-1}>
          <span className="line-mask" style={{ '--l': 0 } as CSSProperties}>
            <span>{contact.heading}</span>
          </span>
        </h2>

        <div className={styles.contactGrid}>
          <div className={styles.contactLead}>
            <p className={styles.contactIntro} data-reveal="">
              {contact.intro}
            </p>
            {commissions.show && (
              <p className={styles.commission} data-open={commissions.open ? 'true' : 'false'}>
                <span aria-hidden="true" />
                {commissions.open ? commissions.openText : commissions.closedText}
              </p>
            )}
            {discord && <DiscordCard id={discord.handle} url={discord.url} />}
          </div>

          <ul className={styles.accounts} aria-label="My accounts">
            {links.map((l, i) => (
              <li key={l.name} data-reveal="" style={{ '--i': i } as CSSProperties}>
                <a className={styles.account} href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => play('tick')}>
                  <span className={styles.accountIcon} aria-hidden="true">
                    <BrandIcon path={l.icon} size={20} />
                  </span>
                  <span className={styles.accountName}>{l.name}</span>
                  <span className={styles.accountHandle}>{l.handle}</span>
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <footer className={styles.footer}>
          <p>
            Made by {profile.name} with React and three.js. The source is on{' '}
            <a href="https://github.com/Prathamnig/Prathamnig.github.io" target="_blank" rel="noopener noreferrer">
              GitHub<span className="visually-hidden"> (opens in a new tab)</span>
            </a>
            .
          </p>
          <div className={styles.footerControls}>
            <ToggleSquash
              label="Sound"
              checked={sound}
              silent
              onChange={(on) => {
                setSound(on)
                play(on ? 'on' : 'off')
              }}
            />
            <ToggleSquash label="Motion" checked={!paused} onChange={(on) => setPaused(!on)} />
            <button
              type="button"
              className={styles.toTop}
              onClick={() => {
                play('tick')
                scrollToTarget(0, document.getElementById('hero-title'))
              }}
            >
              Back to the top
            </button>
          </div>
        </footer>
      </div>
    </section>
  )
}

function DiscordCard({ id, url }: { id: string; url: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef(0)
  const copy = async () => {
    window.clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(id)
      setStatus('copied')
      play('success')
    } catch {
      setStatus('failed')
    }
    timer.current = window.setTimeout(() => setStatus('idle'), 3800)
  }
  return (
    <div className={styles.discord}>
      <p className={styles.discordLabel}>Discord ID</p>
      <p className={styles.discordId}>{id}</p>
      <div className={styles.discordActions}>
        <Magnetic>
          <button type="button" className={ui.btn} onClick={copy} data-status={status}>
            <span data-magnetic-label="">{status === 'copied' ? 'Copied' : 'Copy Discord ID'}</span>
          </button>
        </Magnetic>
        <a className={ui.btnGhost} href={url} target="_blank" rel="noopener noreferrer">
          Open on Discord<span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      </div>
      <span className="visually-hidden" role="status" aria-live="polite">
        {status === 'copied' && `Discord ID copied: ${id}`}
        {status === 'failed' && `Couldn't copy. Select the number and copy it by hand: ${id}`}
      </span>
      {status === 'failed' && <p className={styles.discordFail}>Couldn’t copy. Select the number above and copy it by hand.</p>}
    </div>
  )
}
