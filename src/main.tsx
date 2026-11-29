import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { MotionProvider } from './lib/motion'
import './styles/global.css'

// Scripts are running: enable entrance animations, and hold the hero's
// entrance until the loading screen lifts (skipped with reduced motion).
document.documentElement.classList.add('js')
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.dataset.intro = 'loading'
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionProvider>
      <App />
    </MotionProvider>
  </StrictMode>,
)
