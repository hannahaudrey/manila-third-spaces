import type { Category } from './categories'
import { isCategory } from './categories'
import type { Database } from './database.types'

type PlaceStatsRow = Database['public']['Views']['places_with_stats']['Row']
export type ReviewRow = Database['public']['Tables']['reviews']['Row']
export type PlaceInsert = Database['public']['Tables']['places']['Insert']
export type ReviewInsert = Database['public']['Tables']['reviews']['Insert']

/** A place as the app uses it: non-null fields, typed category, and rating stats. */
export type Place = {
  id: string
  name: string
  category: Category
  description: string | null
  lat: number
  lng: number
  createdAt: string
  /** Average rating to one decimal, or null when there are no reviews. */
  avgRating: number | null
  reviewCount: number
}

/**
 * Postgres marks every view column as nullable, but places_with_stats is built
 * from NOT NULL columns. Convert a row to a Place, or return null if it is malformed.
 */
export function toPlace(row: PlaceStatsRow): Place | null {
  const { id, name, category, lat, lng, created_at } = row
  if (!id || !name || !category || lat == null || lng == null || !created_at) return null
  if (!isCategory(category)) return null
  return {
    id,
    name,
    category,
    description: row.description,
    lat,
    lng,
    createdAt: created_at,
    avgRating: row.avg_rating == null ? null : Number(row.avg_rating),
    reviewCount: row.review_count ?? 0,
  }
}
