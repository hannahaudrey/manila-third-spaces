import { supabase } from '../lib/supabase'
import type { ReviewInsert, ReviewRow } from '../lib/types'

/** A review as the app uses it. */
export type Review = {
  id: string
  placeId: string
  rating: number
  body: string
  displayName: string | null
  createdAt: string
}

export type NewReview = {
  placeId: string
  rating: number
  body: string
  displayName: string | null
}

function toReview(row: ReviewRow): Review {
  return {
    id: row.id,
    placeId: row.place_id,
    rating: row.rating,
    body: row.body,
    displayName: row.display_name,
    createdAt: row.created_at,
  }
}

/** Loads a place's reviews, newest first. */
export async function fetchReviews(placeId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('place_id', placeId)
    .order('created_at', { ascending: false })
  if (error) throw new Error("Couldn't load reviews. Check your connection and try again.")
  return data.map(toReview)
}

/** Saves a review and returns it as stored. An empty display name is stored as null. */
export async function createReview(input: NewReview): Promise<Review> {
  const displayName = input.displayName?.trim() ?? ''
  const row: ReviewInsert = {
    place_id: input.placeId,
    rating: input.rating,
    body: input.body.trim(),
    display_name: displayName === '' ? null : displayName,
  }
  const { data, error } = await supabase.from('reviews').insert(row).select().single()
  if (error) throw new Error("Couldn't save your review. Please try again.")
  return toReview(data)
}
