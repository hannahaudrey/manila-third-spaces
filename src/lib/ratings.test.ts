import { describe, expect, it } from 'vitest'
import { applyNewRating } from './ratings'

describe('applyNewRating', () => {
  it('uses the rating as the average for the first review', () => {
    expect(applyNewRating({ avgRating: null, reviewCount: 0 }, 4)).toEqual({
      avgRating: 4,
      reviewCount: 1,
    })
  })

  it('averages two reviews', () => {
    expect(applyNewRating({ avgRating: 5, reviewCount: 1 }, 4)).toEqual({
      avgRating: 4.5,
      reviewCount: 2,
    })
  })

  it('rounds to one decimal', () => {
    // 5 + 4 + 4 = 13, / 3 = 4.333...
    expect(applyNewRating({ avgRating: 4.5, reviewCount: 2 }, 4)).toEqual({
      avgRating: 4.3,
      reviewCount: 3,
    })
    // 5 + 5 + 4 = 14, / 3 = 4.666...
    expect(applyNewRating({ avgRating: 5, reviewCount: 2 }, 4).avgRating).toBe(4.7)
  })

  it('rounds halves up, like Postgres numeric round', () => {
    // Past 3 ratings sum to 10 (stored 3.3). Add 1: 11 / 4 = 2.75 -> 2.8
    expect(applyNewRating({ avgRating: 3.3, reviewCount: 3 }, 1).avgRating).toBe(2.8)
    // Past 19 ratings sum to 82 (stored 4.3). Add 5: 87 / 20 = 4.35 -> 4.4
    expect(applyNewRating({ avgRating: 4.3, reviewCount: 19 }, 5)).toEqual({
      avgRating: 4.4,
      reviewCount: 20,
    })
  })

  it('recovers the exact past sum from a rounded average for small counts', () => {
    // Past 5, 4, 4 -> stored 4.3. Add 1: 14 / 4 = 3.5
    expect(applyNewRating({ avgRating: 4.3, reviewCount: 3 }, 1).avgRating).toBe(3.5)
    // Past ratings sum to 12 over 7 -> stored 1.7. Add 5: 17 / 8 = 2.125 -> 2.1
    expect(applyNewRating({ avgRating: 1.7, reviewCount: 7 }, 5).avgRating).toBe(2.1)
  })

  it('handles the extremes', () => {
    expect(applyNewRating({ avgRating: 1, reviewCount: 9 }, 1).avgRating).toBe(1)
    expect(applyNewRating({ avgRating: 5, reviewCount: 9 }, 5).avgRating).toBe(5)
    expect(applyNewRating({ avgRating: 5, reviewCount: 1 }, 1).avgRating).toBe(3)
  })

  it('stays close to the true average for large counts', () => {
    const result = applyNewRating({ avgRating: 3.7, reviewCount: 250 }, 5)
    expect(result.reviewCount).toBe(251)
    expect(result.avgRating).toBeGreaterThanOrEqual(3.6)
    expect(result.avgRating).toBeLessThanOrEqual(3.8)
  })

  it('does not mutate the input', () => {
    const place = { avgRating: 4, reviewCount: 2 }
    applyNewRating(place, 1)
    expect(place).toEqual({ avgRating: 4, reviewCount: 2 })
  })
})
