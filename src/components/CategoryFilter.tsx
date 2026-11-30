import { CATEGORIES, CATEGORY_COLORS, CATEGORY_LABELS, type Category } from '../lib/categories'

export type CategoryFilterProps = {
  /** Categories currently shown. */
  enabled: ReadonlySet<Category>
  /** Called when a chip is pressed. The parent flips the category in its set. */
  onToggle: (category: Category) => void
}

// One toggle chip per category, colored to match the pins. On phones the row scrolls sideways.
export function CategoryFilter({ enabled, onToggle }: CategoryFilterProps) {
  return (
    <ul
      aria-label="Filter by category"
      className="-mx-3 flex min-w-0 gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] md:mx-0 md:px-1"
    >
      {CATEGORIES.map((category) => {
        const on = enabled.has(category)
        const color = CATEGORY_COLORS[category]
        return (
          <li key={category} className="shrink-0">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(category)}
              className={`flex min-h-11 min-w-11 items-center gap-2 rounded-full border px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 ${
                on
                  ? 'text-stone-900 hover:brightness-95'
                  : 'border-stone-300 bg-white text-stone-500 hover:bg-stone-100'
              }`}
              // Light tint of the pin color: 8-digit hex, ~15% alpha fill and ~50% alpha border.
              style={on ? { backgroundColor: `${color}26`, borderColor: `${color}80` } : undefined}
            >
              <span
                aria-hidden="true"
                className="box-border size-2.5 rounded-full border-2"
                style={{ borderColor: color, backgroundColor: on ? color : 'transparent' }}
              />
              {CATEGORY_LABELS[category]}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
