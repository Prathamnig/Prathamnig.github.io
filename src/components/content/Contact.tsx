import { useRef, useState, type CSSProperties } from 'react'
import { links } from '../../content/links'
import { profile } from '../../content/profile'
import { BrandIcon, inkFor } from '../BrandIcon'
import styles from './content.module.css'

/** Every account, plus the Discord ID with a copy button. */
export function Contact() {
  const { contact, commissions } = profile
  const discord = links.find((l) => l.name === 'Discord')
  return (
    <div className={styles.contact}>
      <p className={styles.lede}>{contact.intro}</p>
      {commissions.show && (
        <p className={styles.commission} data-open={commissions.open ? 'true' : 'false'}>
          <span className={styles.commissionDot} aria-hidden="true" />
          {commissions.open ? commissions.openText : commissions.closedText}
        </p>
      )}
      {discord && (
        <div className={styles.discord}>
          <div>
            <p className={styles.small}>Discord ID</p>
            <p className={styles.discordId}>{discord.handle}</p>
          </div>
          <CopyButton value={discord.handle} what="Discord ID" />
        </div>
      )}
      <ul className={styles.links} aria-label="My accounts">
        {links.map((l) => (
          <li key={l.name} style={{ '--platform': l.color, '--on-platform': inkFor(l.color) } as CSSProperties}>
            <a className={styles.link} href={l.url} target="_blank" rel="noopener noreferrer">
              <span className={styles.chip}>
                <BrandIcon path={l.icon} size={18} />
              </span>
              <span className={styles.linkName}>{l.name}</span>
              <span className={styles.linkHandle}>{l.handle}</span>
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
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
