import { useState } from 'react'
import { CATEGORIES, CATEGORY_COLORS, CATEGORY_LABELS } from '../lib/categories'

// Small key for pin colors. Starts collapsed on phones to keep the map clear.
export function MapLegend({ defaultOpen }: { defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="pointer-events-auto rounded-lg bg-white/95 text-sm text-stone-700 shadow-md">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
      >
        Legend
        <span aria-hidden="true" className="text-stone-400">
          {open ? '−' : '+'}
        </span>
      </button>
      {open && (
        <ul className="space-y-1.5 px-3 pb-3">
          {CATEGORIES.map((c) => (
            <li key={c} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-3 rounded-full border-2 border-white shadow"
                style={{ backgroundColor: CATEGORY_COLORS[c] }}
              />
              {CATEGORY_LABELS[c]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
