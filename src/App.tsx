import { Story } from './components/Story'
import { Contact } from './components/Contact'
import { Craft } from './components/craft/Craft'
import { Footer } from './components/Footer'
import { Games, hasGames } from './components/Games'
import { Hero } from './components/Hero'
import { Nav } from './components/Nav'
import { Preloader } from './components/Preloader'
import { isDev } from './lib/media'

export default function App() {
  // The games section is hidden on the live site until games.ts has a game.
  const showGames = hasGames() || isDev
  const navItems = [
    ...(hasGames() ? [{ href: '#games', label: 'Games' }] : []),
    { href: '#craft', label: 'Craft' },
    { href: '#about', label: 'About' },
    { href: '#contact', label: 'Contact' },
  ]

  return (
    <>
      <Preloader />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div id="top" />
      <Nav items={navItems} />
      {/* Void scanline: a faint sweep that crawls over the page. */}
      <div className="void-scanline" aria-hidden="true" />
      <main id="main" tabIndex={-1}>
        <Hero />
        <hr className="section-divider" aria-hidden="true" />
        {showGames && <Games />}
        {showGames && <hr className="section-divider" aria-hidden="true" />}
        <Craft />
        <hr className="section-divider" aria-hidden="true" />
        <Story />
        <hr className="section-divider" aria-hidden="true" />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
