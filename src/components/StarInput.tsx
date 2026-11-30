import { useId, useState } from 'react'

type StarInputProps = {
  value: number | null
  onChange: (rating: number) => void
  invalid?: boolean
  /** Id(s) of elements that describe the group, such as an error message. */
  describedBy?: string
  disabled?: boolean
}

const STARS = [1, 2, 3, 4, 5] as const

/**
 * A 1–5 star picker built from native radio inputs, so the browser provides
 * radio group keyboard behavior: Tab moves into and out of the group, and the
 * arrow keys change the rating. The inputs are visually hidden and each label
 * draws a star.
 */
export function StarInput({ value, onChange, invalid, describedBy, disabled }: StarInputProps) {
  const id = useId()
  const labelId = `${id}-label`
  const [hovered, setHovered] = useState<number | null>(null)
  const [focused, setFocused] = useState<number | null>(null)

  // Hover wins over focus, and both preview a rating before it is picked.
  const preview = disabled ? null : (hovered ?? focused)
  const filledUpTo = preview ?? value ?? 0

  return (
    <div>
      <span id={labelId} className="mb-1 block text-sm font-medium text-stone-800">
        Rating
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-required="true"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="-ml-2 flex"
        onMouseLeave={() => setHovered(null)}
      >
        {STARS.map((star) => {
          const inputId = `${id}-${star}`
          const filled = star <= filledUpTo
          // A lighter fill shows a preview that differs from the picked rating.
          const previewing = preview != null && preview !== value
          return (
            <span key={star} className="relative">
              <input
                type="radio"
                id={inputId}
                name={`${id}-rating`}
                value={star}
                checked={value === star}
                disabled={disabled}
                onChange={() => onChange(star)}
                onFocus={() => setFocused(star)}
                onBlur={() => setFocused(null)}
                className="peer sr-only"
              />
              <label
                htmlFor={inputId}
                onMouseEnter={() => setHovered(star)}
                className={[
                  'flex size-11 items-center justify-center rounded-md',
                  'peer-focus-visible:ring-2 peer-focus-visible:ring-stone-900',
                  disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                ].join(' ')}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className={[
                    'size-8 transition-colors',
                    filled
                      ? previewing
                        ? 'fill-amber-300 stroke-amber-500'
                        : 'fill-amber-500 stroke-amber-600'
                      : invalid
                        ? 'fill-transparent stroke-red-600'
                        : 'fill-transparent stroke-stone-400',
                  ].join(' ')}
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                >
                  <path d="M12 2.75l2.84 5.76 6.36.92-4.6 4.49 1.08 6.33L12 17.26l-5.68 2.99 1.08-6.33-4.6-4.49 6.36-.92L12 2.75z" />
                </svg>
                <span className="sr-only">{star === 1 ? '1 star' : `${star} stars`}</span>
              </label>
            </span>
          )
        })}
      </div>
    </div>
  )
}
