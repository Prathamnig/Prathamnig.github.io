import type { CSSProperties } from 'react'
import { links } from '../content/links'
import { profile } from '../content/profile'
import { useMotion } from '../lib/motion'
import { goTo, SECTIONS } from '../lib/site'
import { scrollToTarget } from '../lib/smoothScroll'
import { play, useSound } from '../lib/sound'
import { BrandIcon } from './BrandIcon'
import { Marigold } from './Marigold'
import styles from './Nav.module.css'
import { OriginMenu } from './ui/OriginMenu'
import { SearchExpand } from './ui/SearchExpand'
import { ToggleSquash } from './ui/ToggleSquash'

/** The bar along the top: the mark, search, sound and the menu. */
export function Nav() {
  const [sound, setSound] = useSound()
  const { paused, setPaused } = useMotion()

  const toggleSound = (on: boolean) => {
    setSound(on)
    // Play after enabling, so turning sound on is itself audible.
    play(on ? 'on' : 'off')
  }

  return (
    <header className={styles.nav}>
      <a
        className={styles.brand}
        href="#top"
        onClick={(e) => {
          e.preventDefault()
          play('tick')
          scrollToTarget(0, document.getElementById('main'))
        }}
      >
        <Marigold size={26} />
        <span>{profile.name}</span>
        <span className="visually-hidden">, back to the top</span>
      </a>

      <div className={styles.right}>
        <SearchExpand />
        <ToggleSquash className={styles.sound} label="Sound" checked={sound} onChange={toggleSound} silent />
        <OriginMenu
          label="Menu"
          trigger={
            <>
              <span>Menu</span>
              <span className={styles.burger} aria-hidden="true">
                <span />
                <span />
              </span>
            </>
          }
        >
          {(close) => (
            <div className={styles.menu}>
              <nav aria-label="Sections">
                <ul className={styles.menuList}>
                  {SECTIONS.map((s, i) => (
                    <li key={s.id} className={styles.menuItem} style={{ '--i': i } as CSSProperties}>
                      <a
                        href={`#${s.id}`}
                        onClick={(e) => {
                          e.preventDefault()
                          close(false)
                          goTo(s.id)
                        }}
                      >
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className={styles.menuSettings} style={{ '--i': SECTIONS.length } as CSSProperties}>
                <ToggleSquash label="Sound" checked={sound} onChange={toggleSound} silent />
                <ToggleSquash label="Motion" checked={!paused} onChange={(on) => setPaused(!on)} />
              </div>
              <ul className={styles.menuLinks} aria-label="My accounts" style={{ '--i': SECTIONS.length + 1 } as CSSProperties}>
                {links.map((l) => (
                  <li key={l.name}>
                    <a href={l.url} target="_blank" rel="noopener noreferrer" title={l.name}>
                      <BrandIcon path={l.icon} size={18} />
                      <span className="visually-hidden">{l.name} (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </OriginMenu>
      </div>
    </header>
  )
}
