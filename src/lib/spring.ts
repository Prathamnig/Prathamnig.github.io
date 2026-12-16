/** A tiny damped spring. Used for anything that moves continuously (the
 * gallery, the hand, the orbit) so motion keeps its velocity when the target
 * changes mid-flight instead of restarting a fixed-length tween.
 *
 * stiffness: how hard it pulls toward the target
 * damping:   how quickly it stops wobbling (about 2 * sqrt(stiffness) is critical)
 */
export class Spring {
  value: number
  target: number
  velocity = 0
  stiffness: number
  damping: number

  constructor(value: number, stiffness = 170, damping = 22) {
    this.value = value
    this.target = value
    this.stiffness = stiffness
    this.damping = damping
  }

  /** Advances by dt seconds. Integrates in small fixed steps so a dropped
   * frame never makes it explode. */
  step(dt: number): number {
    let left = Math.min(dt, 1 / 15)
    const h = 1 / 240
    while (left > 0) {
      const t = Math.min(h, left)
      const force = -this.stiffness * (this.value - this.target) - this.damping * this.velocity
      this.velocity += force * t
      this.value += this.velocity * t
      left -= t
    }
    return this.value
  }

  /** Jumps straight to a value (used when the visitor asked for less motion). */
  snap(value = this.target) {
    this.value = value
    this.target = value
    this.velocity = 0
  }

  get settled() {
    return Math.abs(this.value - this.target) < 0.0005 && Math.abs(this.velocity) < 0.0005
  }
}

/** Positive modulo: wraps n into [0, m). */
export const mod = (n: number, m: number) => ((n % m) + m) % m

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
