import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { CATEGORY_COLORS, CATEGORY_LABELS } from '../lib/categories'
import type { Place } from '../lib/types'

export type SearchBoxProps = {
  /** The text in the box. Controlled by the parent. */
  query: string
  onQueryChange: (query: string) => void
  /** Matches to show in the dropdown, already debounced and limited by the parent. */
  results: Place[]
  /** Called when a result is picked by click, tap, or Enter. */
  onPick: (place: Place) => void
}

/**
 * Place search with a dropdown of matches, following the WAI-ARIA combobox
 * pattern (list autocomplete). Focus stays on the input; the highlighted
 * option is announced through aria-activedescendant.
 */
export function SearchBox({ query, onQueryChange, results, onPick }: SearchBoxProps) {
  const id = useId()
  const inputId = `${id}-input`
  const listboxId = `${id}-listbox`
  const optionId = (index: number) => `${id}-option-${index}`

  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)

  // Reset the highlight whenever the results change, during render instead of in an effect.
  const [prevResults, setPrevResults] = useState(results)
  if (results !== prevResults) {
    setPrevResults(results)
    setActiveIndex(-1)
  }

  const hasQuery = query.trim() !== ''
  const expanded = open && hasQuery
  const showOptions = expanded && results.length > 0
  const active = showOptions && activeIndex >= 0 && activeIndex < results.length ? activeIndex : -1

  // Keep the highlighted option visible if the list scrolls.
  useEffect(() => {
    if (active < 0) return
    document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' })
  })

  function pick(place: Place) {
    setOpen(false)
    setActiveIndex(-1)
    onPick(place)
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault()
        if (!hasQuery || results.length === 0) return
        if (!expanded) {
          setOpen(true)
          setActiveIndex(e.key === 'ArrowDown' ? 0 : results.length - 1)
          return
        }
        const step = e.key === 'ArrowDown' ? 1 : -1
        // Wraps around at both ends.
        setActiveIndex((active + step + results.length) % results.length)
        return
      }
      case 'Enter': {
        if (!showOptions) return
        e.preventDefault()
        // With nothing highlighted, Enter picks the top match.
        pick(results[active >= 0 ? active : 0])
        return
      }
      case 'Escape': {
        if (!expanded) return // Let the app-level handler close the panel.
        // Stop the app-level Escape handler from also closing the panel.
        e.stopPropagation()
        e.preventDefault()
        setOpen(false)
        setActiveIndex(-1)
        return
      }
    }
  }

  function clear() {
    onQueryChange('')
    setOpen(false)
    setActiveIndex(-1)
    inputRef.current?.focus()
  }

  return (
    <div className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        Search places
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listboxId}
        aria-activedescendant={active >= 0 ? optionId(active) : undefined}
        enterKeyHint="search"
        placeholder="Search places"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(e) => {
          onQueryChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={`min-h-11 w-full rounded-full border border-stone-300 bg-stone-50 pl-4 text-base text-stone-900 placeholder:text-stone-500 focus-visible:border-stone-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 ${
          query ? 'pr-12' : 'pr-4'
        }`}
      />
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={clear}
          className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-xl leading-none text-stone-500 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
      {/* z-[1100]: above Leaflet's panes and controls, which go up to z-index 1000. */}
      <div
        className={`absolute inset-x-0 top-full z-[1100] mt-1 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-lg ${
          expanded ? '' : 'hidden'
        }`}
      >
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Matching places"
          className={`max-h-80 overflow-y-auto py-1 ${showOptions ? '' : 'hidden'}`}
        >
          {results.map((place, index) => (
            <li
              key={place.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              // mousedown + preventDefault keeps focus in the input, so blur doesn't
              // close the list before the pick registers.
              onMouseDown={(e) => {
                e.preventDefault()
                pick(place)
              }}
              onMouseMove={() => {
                if (index !== active) setActiveIndex(index)
              }}
              className={`flex min-h-11 cursor-pointer items-center gap-3 px-4 py-2 text-base ${
                index === active ? 'bg-stone-100' : ''
              }`}
            >
              <span className="min-w-0 flex-1 truncate text-stone-900">{place.name}</span>
              <span className="flex shrink-0 items-center gap-1.5 text-sm text-stone-500">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[place.category] }}
                />
                {CATEGORY_LABELS[place.category]}
              </span>
            </li>
          ))}
        </ul>
        {expanded && results.length === 0 && (
          <p role="status" className="px-4 py-3 text-base text-stone-500">
            No places match
          </p>
        )}
      </div>
    </div>
  )
}
