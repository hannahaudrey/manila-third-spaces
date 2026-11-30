type StarRatingProps = {
  /** Rating from 0 to 5. Rounded to the nearest half star for display. */
  value: number
  size?: 'sm' | 'md'
}

const STAR_PATH =
  'M10 1.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L10 14.9l-5.25 2.75 1-5.85L1.5 7.7l5.9-.9L10 1.5z'

const SIZE_CLASS = { sm: 'size-4', md: 'size-5' } as const

function Star({ fill, sizeClass }: { fill: number; sizeClass: string }) {
  return (
    <span className={`relative inline-block shrink-0 ${sizeClass}`}>
      <svg viewBox="0 0 20 20" className="absolute inset-0 size-full fill-stone-300">
        <path d={STAR_PATH} />
      </svg>
      {fill > 0 && (
        // Clip the filled star to show a half or full star.
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
          <svg viewBox="0 0 20 20" className={`fill-amber-500 ${sizeClass}`}>
            <path d={STAR_PATH} />
          </svg>
        </span>
      )}
    </span>
  )
}

// Read-only star display with half-star support. For picking a rating, see StarInput.
export function StarRating({ value, size = 'md' }: StarRatingProps) {
  const clamped = Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 5)
  const halves = Math.round(clamped * 2) / 2
  const label = `${Number(clamped.toFixed(1))} out of 5 stars`
  const sizeClass = SIZE_CLASS[size]

  return (
    <span role="img" aria-label={label} className="inline-flex items-center gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} fill={Math.min(Math.max(halves - i, 0), 1)} sizeClass={sizeClass} />
      ))}
    </span>
  )
}
