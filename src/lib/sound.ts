import { useSyncExternalStore } from 'react'

/* UI sounds, synthesised with the Web Audio API: nothing is downloaded and
   nothing plays until the visitor turns sound on. The choice is remembered.

   Every cue is short, quiet and soft-edged: filtered noise for movement,
   sine and triangle tones for state. The master chain ends in a gentle
   compressor so nothing ever spikes. */

export type Cue =
  | 'tick' // a press
  | 'hover' // the faintest touch, for magnetic targets
  | 'on' // a switch turning on
  | 'off' // a switch turning off
  | 'open' // a menu or sheet opening
  | 'close'
  | 'glide' // tabs, filters
  | 'heart' // shortlisting
  | 'success' // a finished action (copied, cleared, loaded)

const KEY = 'pratham.sound'
const listeners = new Set<() => void>()

let enabled = (() => {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
})()

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null
let lastHover = 0

function audio(): AudioContext | null {
  if (ctx) return ctx
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx = new AC({ latencyHint: 'interactive' })
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -20
  comp.ratio.value = 3
  master = ctx.createGain()
  master.gain.value = 0.55
  master.connect(comp).connect(ctx.destination)
  // One second of pink-ish noise, reused by every noise cue.
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = noise.getChannelData(0)
  let b0 = 0
  let b1 = 0
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.997 * b0 + w * 0.029
    b1 = 0.985 * b1 + w * 0.032
    d[i] = (b0 + b1 + w * 0.05) * 1.6
  }
  return ctx
}

function tone(c: AudioContext, at: number, freq: number, dur: number, gain: number, type: OscillatorType = 'sine', glideTo?: number) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, at)
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur * 0.8)
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(gain, at + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(master!)
  o.start(at)
  o.stop(at + dur + 0.02)
}

function hiss(c: AudioContext, at: number, dur: number, gain: number, from: number, to: number, q = 1.2) {
  const src = c.createBufferSource()
  src.buffer = noise
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = q
  f.frequency.setValueAtTime(from, at)
  f.frequency.exponentialRampToValueAtTime(to, at + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(gain, at + dur * 0.35)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(f).connect(g).connect(master!)
  src.start(at, Math.random() * 0.5)
  src.stop(at + dur + 0.02)
}

export function play(cue: Cue) {
  if (!enabled) return
  const c = audio()
  if (!c || !master) return
  if (c.state === 'suspended') void c.resume()
  const t = c.currentTime + 0.005
  switch (cue) {
    case 'tick':
      tone(c, t, 1850, 0.05, 0.05)
      hiss(c, t, 0.03, 0.05, 5200, 3800, 2)
      break
    case 'hover': {
      const now = performance.now()
      if (now - lastHover < 90) return
      lastHover = now
      tone(c, t, 2600, 0.03, 0.012)
      break
    }
    case 'on':
      tone(c, t, 660, 0.07, 0.05, 'triangle')
      tone(c, t + 0.055, 990, 0.1, 0.045, 'triangle')
      break
    case 'off':
      tone(c, t, 880, 0.07, 0.045, 'triangle')
      tone(c, t + 0.055, 587, 0.1, 0.04, 'triangle')
      break
    case 'open':
      hiss(c, t, 0.26, 0.07, 500, 2600)
      tone(c, t + 0.02, 520, 0.18, 0.018, 'sine', 780)
      break
    case 'close':
      hiss(c, t, 0.2, 0.06, 2400, 520)
      break
    case 'glide':
      hiss(c, t, 0.16, 0.05, 1400, 2600, 2.4)
      break
    case 'heart':
      tone(c, t, 240, 0.16, 0.06, 'sine', 520)
      tone(c, t + 0.07, 1046, 0.22, 0.02, 'sine')
      break
    case 'success':
      tone(c, t, 1046.5, 0.42, 0.045, 'sine')
      tone(c, t + 0.09, 1568, 0.55, 0.04, 'sine')
      tone(c, t + 0.09, 3136, 0.3, 0.006, 'sine')
      break
  }
}

/** A rising tone while something is held. Returns a function that stops it;
 * pass true when the hold finished, false when it was let go early. */
export function holdTone(duration: number): (done: boolean) => void {
  if (!enabled) return () => {}
  const c = audio()
  if (!c || !master) return () => {}
  const t = c.currentTime
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(196, t)
  o.frequency.exponentialRampToValueAtTime(587, t + duration / 1000)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.03, t + 0.08)
  o.connect(g).connect(master)
  o.start(t)
  return () => {
    const n = c.currentTime
    g.gain.cancelScheduledValues(n)
    g.gain.setValueAtTime(g.gain.value, n)
    g.gain.exponentialRampToValueAtTime(0.0001, n + 0.12)
    o.stop(n + 0.14)
  }
}

export function setSound(on: boolean) {
  enabled = on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    /* not remembered */
  }
  // Turning sound on is itself a user gesture: start the context here so the
  // first cue is not swallowed by the browser's autoplay rule.
  if (on) {
    const c = audio()
    if (c?.state === 'suspended') void c.resume()
  }
  listeners.forEach((l) => l())
}

export function useSound(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => enabled,
  )
  return [on, setSound]
}
