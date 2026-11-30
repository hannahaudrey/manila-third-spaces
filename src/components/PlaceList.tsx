import { memo, useCallback, useEffect, useRef } from 'react'
import { CATEGORY_COLORS, CATEGORY_LABELS } from '../lib/categories'
import type { Place } from '../lib/types'

type PlaceListProps = {
  // Already filtered and sorted by the parent.
  places: Place[]
  selectedId: string | null
  // Keep this stable (useCallback) so memoized rows don't re-render.
  onSelect: (placeId: string) => void
  loading?: boolean
  /** Shown when `places` is empty, e.g. "No places match" or "No places yet". */
  emptyMessage?: string
}

const SKELETON_ROWS = 6

// Real rows and skeleton rows share this height so the list doesn't jump
// when data arrives. 64 px is well above the 44 px touch target minimum.
const ROW_HEIGHT = 'h-16'

function countLabel(count: number, emptyMessage: string): string {
  if (count === 0) return emptyMessage
  return count === 1 ? '1 place' : `${count} places`
}

function ratingLabel(place: Place): string {
  if (place.avgRating === null || place.reviewCount === 0) return 'No reviews yet'
  const reviews = place.reviewCount === 1 ? '1 review' : `${place.reviewCount} reviews`
  return `★ ${place.avgRating.toFixed(1)} · ${reviews}`
}

type RowProps = {
  place: Place
  selected: boolean
  onSelect: (placeId: string) => void
  registerRef: (placeId: string, el: HTMLButtonElement | null) => void
}

// Memoized so that changing the selection re-renders only the two rows whose
// `selected` flag changed, which keeps 300-row lists smooth.
const PlaceRow = memo(function PlaceRow({ place, selected, onSelect, registerRef }: RowProps) {
  const { id } = place
  const setRef = useCallback(
    (el: HTMLButtonElement | null) => {
      registerRef(id, el)
      return () => registerRef(id, null)
    },
    [id, registerRef],
  )

  return (
    <li>
      <button
        ref={setRef}
        type="button"
        onClick={() => onSelect(id)}
        aria-current={selected ? 'true' : undefined}
        className={`flex ${ROW_HEIGHT} w-full flex-col justify-center gap-1 px-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-stone-900 ${
          selected ? 'bg-stone-100' : 'hover:bg-stone-50'
        }`}
      >
        <span className="block w-full truncate text-sm font-medium text-stone-900">{place.name}</span>
        <span className="flex items-center gap-2 text-xs text-stone-600">
          <span className="flex shrink-0 items-center gap-1">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[place.category] }}
            />
            {CATEGORY_LABELS[place.category]}
          </span>
          <span aria-hidden="true" className="text-stone-300">
            ·
          </span>
          <span className="truncate">{ratingLabel(place)}</span>
        </span>
      </button>
    </li>
  )
})

export function PlaceList({
  places,
  selectedId,
  onSelect,
  loading = false,
  emptyMessage = 'No places match',
}: PlaceListProps) {
  const rowRefs = useRef(new Map<string, HTMLButtonElement>())

  const registerRef = useCallback((placeId: string, el: HTMLButtonElement | null) => {
    if (el) rowRefs.current.set(placeId, el)
    else rowRefs.current.delete(placeId)
  }, [])

  // Keep the selected row visible, e.g. after a pin is clicked on the map (PRD M3).
  useEffect(() => {
    if (selectedId === null) return
    rowRefs.current.get(selectedId)?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  if (loading) {
    return (
      <div aria-busy="true">
        <p className="px-4 py-3 text-sm font-medium text-stone-700">Loading places…</p>
        <ul aria-hidden="true" className="divide-y divide-stone-100">
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <li key={i} className={`flex ${ROW_HEIGHT} flex-col justify-center gap-2 px-4`}>
              <div className="h-4 w-2/3 animate-pulse rounded bg-stone-200" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-stone-100" />
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div>
      <p aria-live="polite" className="px-4 py-3 text-sm font-medium text-stone-700">
        {countLabel(places.length, emptyMessage)}
      </p>
      {places.length > 0 && (
        <ul className="divide-y divide-stone-100">
          {places.map((place) => (
            <PlaceRow
              key={place.id}
              place={place}
              selected={place.id === selectedId}
              onSelect={onSelect}
              registerRef={registerRef}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
