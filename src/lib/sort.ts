import type { Place } from './types'

function compareNames(a: Place, b: Place): number {
  return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
}

/**
 * Sort places for the list view (PRD D4). Returns a new array.
 *
 * - Highest average rating first
 * - Ties: more reviews first, then name A–Z (case- and accent-insensitive)
 * - Places with no reviews (null rating) last, by name
 */
export function sortPlaces(places: Place[]): Place[] {
  return [...places].sort((a, b) => {
    if (a.avgRating === null || b.avgRating === null) {
      if (a.avgRating !== null) return -1
      if (b.avgRating !== null) return 1
      return compareNames(a, b)
    }
    return b.avgRating - a.avgRating || b.reviewCount - a.reviewCount || compareNames(a, b)
  })
}
