import type { Category } from './categories'
import type { Place } from './types'

export type FilterOptions = {
  /** Free text matched against place names. Trimmed; empty matches every place. */
  query: string
  /** Categories to keep. A place whose category is not in the set is hidden. */
  categories: ReadonlySet<Category>
}

function normalize(query: string): string {
  return query.trim().toLowerCase()
}

/**
 * Places that pass the category filter and contain the query in their name
 * (case-insensitive, partial). Keeps the input order.
 */
export function filterPlaces(places: Place[], { query, categories }: FilterOptions): Place[] {
  const q = normalize(query)
  return places.filter(
    (place) => categories.has(place.category) && (q === '' || place.name.toLowerCase().includes(q)),
  )
}

/**
 * Up to `limit` name matches for the search dropdown. Names that start with the
 * query come first, then names that contain it elsewhere; each group keeps the
 * input order. An empty query returns no results.
 */
export function searchPlaces(places: Place[], query: string, limit = 8): Place[] {
  const q = normalize(query)
  if (q === '' || limit <= 0) return []
  const prefix: Place[] = []
  const rest: Place[] = []
  for (const place of places) {
    const index = place.name.toLowerCase().indexOf(q)
    if (index === 0) prefix.push(place)
    else if (index > 0) rest.push(place)
  }
  return [...prefix, ...rest].slice(0, limit)
}
