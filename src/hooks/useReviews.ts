import { useCallback, useEffect, useState } from 'react'
import { fetchReviews, type Review } from '../api/reviews'

export type ReviewsState = {
  reviews: Review[]
  loading: boolean
  error: string | null
  /** Fetch the current place's reviews again (e.g. after an error). */
  retry: () => void
  /** Prepend a newly created review to the current place's list and cache. */
  addReview: (review: Review) => void
}

// Session cache: re-opening a place shows its reviews without another request.
const cache = new Map<string, Review[]>()

type Loaded = { placeId: string | null; reviews: Review[]; error: string | null }

function initial(placeId: string | null): Loaded {
  return { placeId, reviews: (placeId && cache.get(placeId)) || [], error: null }
}

export function useReviews(placeId: string | null): ReviewsState {
  const [loaded, setLoaded] = useState<Loaded>(() => initial(placeId))
  const [attempt, setAttempt] = useState(0)

  // Switching places: show cached reviews right away, or start loading.
  // Adjusting state during render avoids a flash of the previous place's reviews.
  if (loaded.placeId !== placeId) setLoaded(initial(placeId))

  useEffect(() => {
    if (!placeId || cache.has(placeId)) return
    let cancelled = false
    fetchReviews(placeId)
      .then((reviews) => {
        // The data is valid for its place, so cache it even if the user moved on.
        cache.set(placeId, reviews)
        if (!cancelled) setLoaded({ placeId, reviews, error: null })
      })
      .catch((e: unknown) => {
        if (cancelled) return
        const error = e instanceof Error ? e.message : "Couldn't load reviews."
        setLoaded({ placeId, reviews: [], error })
      })
    // Ignore the response if the place changes before it arrives.
    return () => {
      cancelled = true
    }
  }, [placeId, attempt])

  const retry = useCallback(() => {
    setLoaded((prev) => ({ ...prev, error: null }))
    setAttempt((n) => n + 1)
  }, [])

  const addReview = useCallback((review: Review) => {
    const cached = cache.get(review.placeId)
    if (cached) cache.set(review.placeId, [review, ...cached])
    setLoaded((prev) =>
      prev.placeId === review.placeId ? { ...prev, reviews: [review, ...prev.reviews] } : prev,
    )
  }, [])

  const { reviews, error } = loaded
  const loading = placeId !== null && !cache.has(placeId) && error === null

  return { reviews, loading, error, retry, addReview }
}
