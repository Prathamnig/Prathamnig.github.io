import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type MotionState = {
  /** True when nothing should move on its own: the visitor pressed
   * "Pause motion", or their system asks for reduced motion. */
  paused: boolean
  setPaused: (paused: boolean) => void
  /** True when the system asks for reduced motion. Springs snap instead of
   * animating, and nothing drifts on its own. */
  reduced: boolean
}

const MotionContext = createContext<MotionState>({
  paused: true,
  setPaused: () => {},
  reduced: true,
})

const query = '(prefers-reduced-motion: reduce)'

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches)
  const [paused, setPaused] = useState(reduced)

  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => {
      setReduced(mq.matches)
      setPaused(mq.matches)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // CSS hook so decorative loops ([data-loop]) can pause too.
  useEffect(() => {
    document.documentElement.dataset.motion = paused ? 'paused' : 'running'
  }, [paused])

  return <MotionContext value={{ paused, setPaused, reduced }}>{children}</MotionContext>
}

export function useMotion() {
  return useContext(MotionContext)
}
