import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type MotionState = {
  /** True when the visitor has paused motion, or asked their system for less motion. */
  paused: boolean
  setPaused: (paused: boolean) => void
  /** True when the system asks for reduced motion. */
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
      if (mq.matches) setPaused(true)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return <MotionContext value={{ paused, setPaused, reduced }}>{children}</MotionContext>
}

export function useMotion() {
  return useContext(MotionContext)
}
