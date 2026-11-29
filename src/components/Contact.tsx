import { useRef, useState, type CSSProperties } from 'react'
import { links } from '../content/links'
import { profile } from '../content/profile'
import { BrandIcon, inkFor } from './BrandIcon'
import styles from './Contact.module.css'

export function Contact() {
  const { contact, commissions } = profile
  return (
    <section id="contact" className={`layer ${styles.section}`} aria-labelledby="contact-title">
      <div className={`page ${styles.grid}`}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            Connect
          </p>
          <h2 id="contact-title" className={styles.title}>
            {contact.heading}
          </h2>
          <p className={styles.lede}>{contact.intro}</p>
          {commissions.show && (
            <p className={styles.commission} data-open={commissions.open ? 'true' : 'false'}>
              <span className={styles.dot} aria-hidden="true" />
              {commissions.open ? commissions.openText : commissions.closedText}
            </p>
          )}
        </div>

        <ul className={styles.list}>
          {links.map((l) => (
            <li
              key={l.name}
              className={styles.row}
              style={{ '--platform': l.color, '--on-platform': inkFor(l.color) } as CSSProperties}
            >
              <a className={styles.link} href={l.url} target="_blank" rel="noopener noreferrer">
                <span className={styles.chip}>
                  <BrandIcon path={l.icon} size={18} />
                </span>
                <span className={styles.text}>
                  <span className={styles.name}>{l.name}</span>
                  <span className={styles.handle}>{l.handle}</span>
                </span>
                <span className={styles.arrow} aria-hidden="true">↗</span>
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
              {l.name === 'Discord' && <CopyButton value={l.handle} what="Discord ID" />}
            </li>
          ))}
        </ul>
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
    <span className={styles.copyWrap}>
      <button type="button" className={styles.copy} onClick={copy} data-status={status}>
        {status === 'copied' ? 'Copied' : `Copy ${what}`}
      </button>
      <span className={styles.copyStatus} role="status" aria-live="polite">
        {status === 'copied' && `${what} copied: ${value}`}
        {status === 'failed' && `Couldn't copy. Select the number and copy it by hand: ${value}`}
      </span>
    </span>
  )
}
