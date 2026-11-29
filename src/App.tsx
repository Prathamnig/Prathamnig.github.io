import { About } from './components/About'
import { Band } from './components/Band'
import { Contact } from './components/Contact'
import { Craft } from './components/Craft'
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
      <Nav items={navItems} />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Band />
        {showGames && <Games />}
        <Craft />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
