import { useState } from 'react'
import { play } from '../../lib/sound'
import styles from './ui.module.css'

/* Button to progress: the button itself becomes the progress bar. It
   narrows into a track, fills as real work reports in, names the step it is
   on, then turns into a short confirmation. Progress is never faked: the
   task calls report() as each real stage finishes. */

export type Report = (progress: number, step: string) => void

type Props = {
  label: string
  doneLabel: string
  task: (report: Report) => Promise<void>
  className?: string
}

export function ProgressButton({ label, doneLabel, task, className }: Props) {
  const [state, setState] = useState<'idle' | 'working' | 'done' | 'failed'>('idle')
  const [progress, setProgress] = useState(0)
  const [step, setStep] = useState('')

  const run = async () => {
    if (state === 'working') return
    play('tick')
    setState('working')
    setProgress(0.04)
    setStep('Starting')
    try {
      await task((p, s) => {
        setProgress(Math.max(0.04, Math.min(1, p)))
        setStep(s)
      })
      setProgress(1)
      setState('done')
      play('success')
    } catch {
      setState('failed')
    }
  }

  const pct = Math.round(progress * 100)
  return (
    <div className={`${styles.progress} ${className ?? ''}`} data-state={state}>
      <button
        type="button"
        className={styles.progressButton}
        onClick={run}
        disabled={state === 'working' || state === 'done'}
        aria-describedby="progress-status"
        style={{ '--p': progress } as React.CSSProperties}
      >
        <span className={styles.progressFill} aria-hidden="true" />
        <span className={styles.progressLabel}>
          {state === 'idle' && label}
          {state === 'working' && (
            <>
              <span>{step}</span>
              <span className={styles.progressPct}>{pct}%</span>
            </>
          )}
          {state === 'done' && doneLabel}
          {state === 'failed' && 'Try again'}
        </span>
      </button>
      <span id="progress-status" className="visually-hidden" role="status" aria-live="polite">
        {state === 'working' && `${step}, ${pct} percent`}
        {state === 'done' && doneLabel}
        {state === 'failed' && 'That did not work. Press the button to try again.'}
      </span>
    </div>
  )
}
