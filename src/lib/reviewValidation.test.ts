import { describe, expect, it } from 'vitest'
import { charCount, REVIEW_LIMITS, validateReview } from './reviewValidation'

const valid = { rating: 4, body: 'Quiet, good wifi.', displayName: 'Ana' }

describe('REVIEW_LIMITS', () => {
  it('matches the database limits', () => {
    expect(REVIEW_LIMITS).toEqual({ body: 1000, displayName: 40 })
  })
})

describe('charCount', () => {
  it('counts code points, not UTF-16 units', () => {
    expect(charCount('abc')).toBe(3)
    expect(charCount('😀')).toBe(1)
    expect(charCount('')).toBe(0)
  })
})

describe('validateReview', () => {
  it('accepts a valid review', () => {
    expect(validateReview(valid)).toEqual({
      ok: true,
      value: { rating: 4, body: 'Quiet, good wifi.', displayName: 'Ana' },
    })
  })

  it('trims the body and display name', () => {
    expect(validateReview({ rating: 5, body: '  Great  \n', displayName: '\t Ana ' })).toEqual({
      ok: true,
      value: { rating: 5, body: 'Great', displayName: 'Ana' },
    })
  })

  it('keeps line breaks inside the body', () => {
    const result = validateReview({ ...valid, body: 'Line one\nLine two' })
    expect(result.ok && result.value.body).toBe('Line one\nLine two')
  })

  describe('rating', () => {
    it('is required', () => {
      const result = validateReview({ ...valid, rating: null })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(Object.keys(result.errors)).toEqual(['rating'])
    })

    it.each([1, 2, 3, 4, 5])('accepts %i', (rating) => {
      expect(validateReview({ ...valid, rating }).ok).toBe(true)
    })

    it.each([0, 6, -1, 2.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects %s', (rating) => {
      const result = validateReview({ ...valid, rating })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.rating).toBeTruthy()
    })
  })

  describe('body', () => {
    it('is required', () => {
      const result = validateReview({ ...valid, body: '' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.body).toBeTruthy()
    })

    it('rejects whitespace-only text', () => {
      const result = validateReview({ ...valid, body: '   \n\t  ' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.body).toBeTruthy()
    })

    it('accepts a single character', () => {
      expect(validateReview({ ...valid, body: 'k' }).ok).toBe(true)
    })

    it('accepts exactly 1,000 characters', () => {
      expect(validateReview({ ...valid, body: 'a'.repeat(1000) }).ok).toBe(true)
    })

    it('rejects 1,001 characters', () => {
      const result = validateReview({ ...valid, body: 'a'.repeat(1001) })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.body).toBeTruthy()
    })

    it('measures length after trimming', () => {
      expect(validateReview({ ...valid, body: `  ${'a'.repeat(1000)}  ` }).ok).toBe(true)
    })

    it('counts each emoji as one character, like Postgres', () => {
      expect(validateReview({ ...valid, body: '😀'.repeat(1000) }).ok).toBe(true)
      expect(validateReview({ ...valid, body: '😀'.repeat(1001) }).ok).toBe(false)
    })
  })

  describe('displayName', () => {
    it('is optional and becomes null when empty', () => {
      expect(validateReview({ ...valid, displayName: '' })).toEqual({
        ok: true,
        value: { ...valid, displayName: null },
      })
    })

    it('becomes null when only whitespace', () => {
      expect(validateReview({ ...valid, displayName: '    ' })).toEqual({
        ok: true,
        value: { ...valid, displayName: null },
      })
    })

    it('accepts exactly 40 characters', () => {
      expect(validateReview({ ...valid, displayName: 'n'.repeat(40) }).ok).toBe(true)
    })

    it('rejects 41 characters', () => {
      const result = validateReview({ ...valid, displayName: 'n'.repeat(41) })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.displayName).toBeTruthy()
    })

    it('measures length after trimming', () => {
      expect(validateReview({ ...valid, displayName: ` ${'n'.repeat(40)} ` }).ok).toBe(true)
    })
  })

  it('reports every invalid field at once', () => {
    const result = validateReview({ rating: null, body: ' ', displayName: 'n'.repeat(41) })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(['body', 'displayName', 'rating'])
    }
  })

  it('reports only the invalid fields', () => {
    const result = validateReview({ ...valid, body: '' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(['body'])
  })
})
