/** A platform icon from its 24 x 24 SVG path. Decorative: the link text names the platform. */
export function BrandIcon({ path, size = 20 }: { path: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d={path} fill="currentColor" />
    </svg>
  )
}

/** Picks black or white for an icon drawn on top of `hex`, whichever reads better. */
export function inkFor(hex: string): string {
  const n = hex.replace('#', '')
  const full = n.length === 3 ? n.split('').map((c) => c + c).join('') : n
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  const vsInk = (L + 0.05) / (0.0095 + 0.05) // --graphite (#15191b) luminance is about 0.0095
  const vsWhite = 1.05 / (L + 0.05)
  return vsInk >= vsWhite ? 'var(--graphite)' : '#ffffff'
}
