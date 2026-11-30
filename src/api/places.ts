import { supabase } from '../lib/supabase'
import { toPlace, type Place } from '../lib/types'

/** Loads every place with its rating stats in one request. */
export async function fetchPlaces(): Promise<Place[]> {
  const { data, error } = await supabase.from('places_with_stats').select('*')
  if (error) throw new Error(error.message)
  return data.map(toPlace).filter((p): p is Place => p !== null)
}
