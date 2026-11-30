import { describe, expect, it } from 'vitest'
import { toPlace } from './types'

const row = {
  id: 'a1',
  name: 'Cafe Test',
  category: 'cafe',
  description: null,
  lat: 14.6,
  lng: 121.0,
  created_at: '2026-11-30T00:00:00Z',
  avg_rating: 4.5,
  review_count: 2,
}

describe('toPlace', () => {
  it('converts a valid row', () => {
    expect(toPlace(row)).toEqual({
      id: 'a1',
      name: 'Cafe Test',
      category: 'cafe',
      description: null,
      lat: 14.6,
      lng: 121.0,
      createdAt: '2026-11-30T00:00:00Z',
      avgRating: 4.5,
      reviewCount: 2,
    })
  })

  it('keeps a null average and defaults the count to 0', () => {
    const place = toPlace({ ...row, avg_rating: null, review_count: null })
    expect(place?.avgRating).toBeNull()
    expect(place?.reviewCount).toBe(0)
  })

  it('rejects rows with missing fields or an unknown category', () => {
    expect(toPlace({ ...row, id: null })).toBeNull()
    expect(toPlace({ ...row, category: 'mall' })).toBeNull()
  })
})
