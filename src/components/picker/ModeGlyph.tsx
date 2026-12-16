import type { Mode } from '../../lib/modes'

/** One line icon per view, drawn on a 24 px grid with a 1.6 px stroke.
 * Decorative: the row's text names the view. */
export function ModeGlyph({ mode }: { mode: Mode }) {
  const common = {
    viewBox: '0 0 24 24',
    width: 22,
    height: 22,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  switch (mode) {
    case 'gallery':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7.5" height="9" rx="1.6" />
          <rect x="13.5" y="3" width="7.5" height="5.5" rx="1.6" />
          <rect x="3" y="15" width="7.5" height="6" rx="1.6" />
          <rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.6" />
        </svg>
      )
    case 'hand':
      return (
        <svg {...common}>
          <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11" />
          <path d="M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5" />
          <path d="M14 10.5V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L3.2 15.5a1.6 1.6 0 0 1 2.6-1.9L8 16" />
        </svg>
      )
    case 'space':
      return (
        <svg {...common}>
          <rect x="7" y="5" width="10" height="9" rx="3" />
          <path d="M9.5 9h5" />
          <ellipse cx="12" cy="13" rx="10" ry="3.6" transform="rotate(-12 12 13)" />
        </svg>
      )
    case 'classic':
      return (
        <svg {...common}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M8.5 8h7M8.5 11.5h7M8.5 15h4.5" />
        </svg>
      )
  }
}
