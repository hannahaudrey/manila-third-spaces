import type { Category } from '../lib/categories'
import { supabase } from '../lib/supabase'
import { toPlace, type Place, type PlaceInsert } from '../lib/types'

/** Loads every place with its rating stats in one request. */
export async function fetchPlaces(): Promise<Place[]> {
  const { data, error } = await supabase.from('places_with_stats').select('*')
  if (error) throw new Error(error.message)
  return data.map(toPlace).filter((p): p is Place => p !== null)
}

export type CreatePlaceInput = {
  name: string
  category: Category
  description: string | null
  lat: number
  lng: number
}

const SAVE_FAILED = "Couldn't save this place. Check your connection and try again."

/**
 * Inserts a place and returns it as a Place. A new place has no reviews yet,
 * so its stats start at avgRating null and reviewCount 0.
 */
export async function createPlace(input: CreatePlaceInput): Promise<Place> {
  const row: PlaceInsert = {
    name: input.name,
    category: input.category,
    description: input.description,
    lat: input.lat,
    lng: input.lng,
  }
  const { data, error } = await supabase.from('places').insert(row).select().single()
  if (error || !data) throw new Error(SAVE_FAILED)
  const place = toPlace({ ...data, avg_rating: null, review_count: 0 })
  if (!place) throw new Error(SAVE_FAILED)
  return place
}
