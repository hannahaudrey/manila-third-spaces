import { CATEGORIES, CATEGORY_COLORS, CATEGORY_LABELS } from '../lib/categories'

// Search box and category chips. Visual only for now: wired up in later tickets.
export function TopBar() {
  return (
    <header className="z-20 flex shrink-0 flex-col gap-2 border-b border-stone-200 bg-white px-3 py-2 md:flex-row md:items-center md:gap-4 md:px-4">
      <h1 className="sr-only">Manila Third Spaces</h1>
      <div className="w-full md:w-80 md:shrink-0" role="search">
        <label htmlFor="place-search" className="sr-only">
          Search places
        </label>
        <input
          id="place-search"
          type="search"
          placeholder="Search places"
          autoComplete="off"
          className="min-h-11 w-full rounded-full border border-stone-300 bg-stone-50 px-4 text-base text-stone-900 placeholder:text-stone-500 focus-visible:border-stone-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
        />
      </div>
      <ul
        aria-label="Filter by category"
        className="-mx-3 flex min-w-0 gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] md:mx-0 md:px-1"
      >
        {CATEGORIES.map((category) => (
          <li key={category} className="shrink-0">
            <button
              type="button"
              aria-pressed={false}
              className="flex min-h-11 min-w-11 items-center gap-2 rounded-full border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
            >
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[category] }}
              />
              {CATEGORY_LABELS[category]}
            </button>
          </li>
        ))}
      </ul>
    </header>
  )
}
