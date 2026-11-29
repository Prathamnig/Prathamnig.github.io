import { useRef, useState, type CSSProperties } from 'react'
import { links } from '../content/links'
import { profile } from '../content/profile'
import { BrandIcon, inkFor } from './BrandIcon'
import styles from './Contact.module.css'

export function Contact() {
  const { contact, commissions } = profile
  const discord = links.find((l) => l.name === 'Discord')
  return (
    <section id="contact" className={styles.section} aria-labelledby="contact-title">
      <div className={`page ${styles.inner}`}>
        <h2 id="contact-title" className={styles.title}>
          {contact.heading}
        </h2>

        <div className={styles.grid}>
          <div className={styles.side}>
            <p className={styles.lede}>{contact.intro}</p>
            {commissions.show && (
              <p className={styles.commission} data-open={commissions.open ? 'true' : 'false'}>
                <span className={styles.dot} aria-hidden="true" />
                {commissions.open ? commissions.openText : commissions.closedText}
              </p>
            )}
            {discord && (
              <div className={styles.discord}>
                <p className={styles.discordLabel}>Discord ID</p>
                <p className={styles.discordId}>{discord.handle}</p>
                <CopyButton value={discord.handle} what="Discord ID" />
              </div>
            )}
          </div>

          <ul className={styles.list} aria-label="My accounts">
            {links.map((l) => (
              <li key={l.name} style={{ '--platform': l.color, '--on-platform': inkFor(l.color) } as CSSProperties}>
                <a className={styles.link} href={l.url} target="_blank" rel="noopener noreferrer">
                  <span className={styles.chip}>
                    <BrandIcon path={l.icon} size={18} />
                  </span>
                  <span className={styles.name}>{l.name}</span>
                  <span className={styles.handle}>{l.handle}</span>
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function CopyButton({ value, what }: { value: string; what: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | undefined>(undefined)

  const copy = async () => {
    window.clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
    timer.current = window.setTimeout(() => setStatus('idle'), 4000)
  }

  return (
    <>
      <button type="button" className={styles.copy} onClick={copy} data-status={status}>
        {status === 'copied' ? 'Copied' : `Copy ${what}`}
      </button>
      <span className={styles.copyStatus} role="status" aria-live="polite">
        {status === 'copied' && `${what} copied: ${value}`}
        {status === 'failed' && `Couldn't copy. Select the number and copy it by hand: ${value}`}
      </span>
    </>
  )
}
