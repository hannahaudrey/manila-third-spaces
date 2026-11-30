import { describe, expect, it } from 'vitest'
import { formatRating, formatReviewDate } from './format'

describe('formatReviewDate', () => {
  it('formats an ISO timestamp as a short US date', () => {
    // Midday UTC, so the date is the same in every time zone from UTC-11 to UTC+11.
    expect(formatReviewDate('2026-11-30T12:00:00Z')).toBe('Nov 30, 2026')
  })

  it('handles Postgres timestamps with an offset and microseconds', () => {
    expect(formatReviewDate('2026-01-05T12:00:00.123456+00:00')).toBe('Jan 5, 2026')
  })

  it('returns an empty string for an invalid date', () => {
    expect(formatReviewDate('not a date')).toBe('')
  })
})

describe('formatRating', () => {
  it('formats to one decimal', () => {
    expect(formatRating(4.5)).toBe('4.5')
    expect(formatRating(4)).toBe('4.0')
    expect(formatRating(3.66)).toBe('3.7')
  })

  it('returns an empty string for no rating', () => {
    expect(formatRating(null)).toBe('')
  })
})
