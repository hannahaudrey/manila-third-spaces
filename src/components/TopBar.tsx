import type { ReactNode } from 'react'
import { CATEGORIES, type Category } from '../lib/categories'
import { CategoryFilter } from './CategoryFilter'

export type TopBarProps = {
  /** The search control, normally a <SearchBox />. */
  search?: ReactNode
  /** The category chips, normally a <CategoryFilter />. */
  filter?: ReactNode
}

const ALL_CATEGORIES: ReadonlySet<Category> = new Set(CATEGORIES)
const noop = () => {}

/**
 * The app header: search on the left, category chips on the right. Stacked on
 * phones, one row from `md` up.
 *
 * TopBar is layout only. It takes its two controls as slots so App owns the
 * search and filter state and passes in wired-up components:
 *
 *   <TopBar
 *     search={<SearchBox query={query} onQueryChange={setQuery} results={results} onPick={pick} />}
 *     filter={<CategoryFilter enabled={enabled} onToggle={toggle} />}
 *   />
 *
 * Both slots are optional. A missing slot renders a static placeholder that
 * looks like the real control but does nothing.
 */
export function TopBar({ search, filter }: TopBarProps) {
  return (
    <header className="z-20 flex shrink-0 flex-col gap-2 border-b border-stone-200 bg-white px-3 py-2 md:flex-row md:items-center md:gap-4 md:px-4">
      <h1 className="sr-only">Manila Third Spaces</h1>
      <div className="w-full md:w-80 md:shrink-0" role="search">
        {search ?? <SearchPlaceholder />}
      </div>
      {filter ?? <CategoryFilter enabled={ALL_CATEGORIES} onToggle={noop} />}
    </header>
  )
}

function SearchPlaceholder() {
  return (
    <>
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
    </>
  )
}
