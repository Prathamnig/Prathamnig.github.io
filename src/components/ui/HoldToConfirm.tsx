import { useEffect, useRef, useState } from 'react'
import { holdTone, play } from '../../lib/sound'
import styles from './ui.module.css'

/* Hold to confirm: for actions that can't be undone. Press and hold (mouse,
   touch, or Space / Enter on the keyboard). A fill sweeps across while held;
   let go early and it drains back. Finishing confirms, flashes marigold, and
   says what happened. */

type Props = {
  label: string
  doneLabel: string
  onConfirm: () => void
  /** How long to hold, in milliseconds. */
  duration?: number
  disabled?: boolean
  className?: string
}

export function HoldToConfirm({ label, doneLabel, onConfirm, duration = 1300, disabled, className }: Props) {
  const [state, setState] = useState<'idle' | 'holding' | 'done'>('idle')
  const fill = useRef<HTMLSpanElement>(null)
  const progress = useRef(0)
  const raf = useRef(0)
  const stopTone = useRef<((done: boolean) => void) | null>(null)
  const holding = useRef(false)
  const confirmRef = useRef(onConfirm)
  useEffect(() => {
    confirmRef.current = onConfirm
  })
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const paint = () => fill.current?.parentElement?.style.setProperty('--hold', progress.current.toFixed(4))

  const animate = (dir: 1 | -1) => {
    cancelAnimationFrame(raf.current)
    let last = performance.now()
    const step = (now: number) => {
      const dt = now - last
      last = now
      // Draining is faster than filling, so letting go feels immediate.
      progress.current = Math.min(1, Math.max(0, progress.current + (dir * dt) / (dir > 0 ? duration : duration / 3)))
      paint()
      if (dir > 0 && progress.current >= 1) {
        holding.current = false
        stopTone.current?.(true)
        stopTone.current = null
        setState('done')
        play('success')
        navigator.vibrate?.(18)
        confirmRef.current()
        return
      }
      if (dir < 0 && progress.current <= 0) return
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }

  const begin = () => {
    if (state === 'done' || holding.current) return
    holding.current = true
    setState('holding')
    stopTone.current = holdTone(duration * (1 - progress.current))
    animate(1)
  }
  const release = () => {
    if (!holding.current || progress.current >= 1) return
    holding.current = false
    stopTone.current?.(false)
    stopTone.current = null
    setState('idle')
    animate(-1)
  }

  // After confirming, reset so the control can be used again later.
  useEffect(() => {
    if (state !== 'done') return
    const t = window.setTimeout(() => {
      progress.current = 0
      paint()
      setState('idle')
    }, 2200)
    return () => clearTimeout(t)
  }, [state])

  return (
    <>
    <button
      type="button"
      className={`${styles.hold} ${className ?? ''}`}
      data-state={state}
      disabled={disabled && state !== 'done'}
      aria-describedby="hold-hint"
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        begin()
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault()
          begin()
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') release()
      }}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span ref={fill} className={styles.holdFill} aria-hidden="true" />
      <span className={styles.holdLabel}>{state === 'done' ? doneLabel : label}</span>
      <span className={styles.holdLabelInk} aria-hidden="true">
        {state === 'done' ? doneLabel : label}
      </span>
      <span id="hold-hint" className="visually-hidden">
        Press and hold to confirm.
      </span>
    </button>
    <span className="visually-hidden" role="status">
      {state === 'done' ? doneLabel : ''}
    </span>
    </>
  )
}
