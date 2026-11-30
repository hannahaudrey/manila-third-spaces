import { useCallback, useEffect, useState } from 'react'
import { fetchPlaces } from '../api/places'
import type { Place } from '../lib/types'

export type PlacesState = {
  places: Place[]
  loading: boolean
  error: string | null
  /** Fetch all places again (e.g. after an error). */
  reload: () => void
  /** Add a newly created place, or replace an existing one with the same id. */
  upsertPlace: (place: Place) => void
}

export function usePlaces(): PlacesState {
  const [places, setPlaces] = useState<Place[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchPlaces()
      .then((rows) => {
        if (cancelled) return
        setPlaces(rows)
        setError(null)
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load places.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    setAttempt((n) => n + 1)
  }, [])

  const upsertPlace = useCallback((place: Place) => {
    setPlaces((prev) => {
      const i = prev.findIndex((p) => p.id === place.id)
      if (i === -1) return [...prev, place]
      const next = prev.slice()
      next[i] = place
      return next
    })
  }, [])

  return { places, loading, error, reload, upsertPlace }
}
