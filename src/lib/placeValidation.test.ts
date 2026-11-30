import { describe, expect, it } from 'vitest'
import { CATEGORIES } from './categories'
import { charCount, PLACE_LIMITS, validatePlace } from './placeValidation'

const valid = { name: 'Commune Cafe', category: 'cafe', description: 'Quiet upstairs.' }

describe('validatePlace', () => {
  it('accepts a valid place', () => {
    expect(validatePlace(valid)).toEqual({
      ok: true,
      value: { name: 'Commune Cafe', category: 'cafe', description: 'Quiet upstairs.' },
    })
  })

  it('accepts every category', () => {
    for (const category of CATEGORIES) {
      expect(validatePlace({ ...valid, category }).ok).toBe(true)
    }
  })

  it('trims all fields', () => {
    const result = validatePlace({ name: '  Commune  ', category: ' park ', description: '\n Shady \t' })
    expect(result).toEqual({ ok: true, value: { name: 'Commune', category: 'park', description: 'Shady' } })
  })

  describe('name', () => {
    it('rejects an empty name', () => {
      const result = validatePlace({ ...valid, name: '' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.name).toBeTruthy()
    })

    it('rejects a whitespace-only name', () => {
      const result = validatePlace({ ...valid, name: '   \t\n ' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.name).toBeTruthy()
    })

    it('accepts a 1-character name', () => {
      expect(validatePlace({ ...valid, name: 'X' }).ok).toBe(true)
    })

    it('accepts a name at the limit', () => {
      expect(validatePlace({ ...valid, name: 'a'.repeat(PLACE_LIMITS.name) }).ok).toBe(true)
    })

    it('rejects a name over the limit', () => {
      const result = validatePlace({ ...valid, name: 'a'.repeat(PLACE_LIMITS.name + 1) })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.name).toMatch(/80/)
    })

    it('measures the limit after trimming', () => {
      expect(validatePlace({ ...valid, name: `  ${'a'.repeat(PLACE_LIMITS.name)}  ` }).ok).toBe(true)
    })

    it('counts each emoji as one character, like Postgres', () => {
      expect(validatePlace({ ...valid, name: '😀'.repeat(PLACE_LIMITS.name) }).ok).toBe(true)
      expect(validatePlace({ ...valid, name: '😀'.repeat(PLACE_LIMITS.name + 1) }).ok).toBe(false)
    })
  })

  describe('category', () => {
    it('rejects a missing category', () => {
      const result = validatePlace({ ...valid, category: '' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.category).toBeTruthy()
    })

    it('rejects an unknown category', () => {
      const result = validatePlace({ ...valid, category: 'mall' })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.category).toBeTruthy()
    })

    it('is case-sensitive', () => {
      expect(validatePlace({ ...valid, category: 'Cafe' }).ok).toBe(false)
    })
  })

  describe('description', () => {
    it('turns an empty description into null', () => {
      const result = validatePlace({ ...valid, description: '' })
      expect(result).toEqual({ ok: true, value: { name: 'Commune Cafe', category: 'cafe', description: null } })
    })

    it('turns a whitespace-only description into null', () => {
      const result = validatePlace({ ...valid, description: '   \n  ' })
      expect(result.ok).toBe(true)
      if (result.ok) expect(result.value.description).toBeNull()
    })

    it('accepts a description at the limit', () => {
      expect(validatePlace({ ...valid, description: 'a'.repeat(PLACE_LIMITS.description) }).ok).toBe(true)
    })

    it('rejects a description over the limit', () => {
      const result = validatePlace({ ...valid, description: 'a'.repeat(PLACE_LIMITS.description + 1) })
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.errors.description).toMatch(/280/)
    })

    it('measures the limit after trimming', () => {
      const padded = `   ${'a'.repeat(PLACE_LIMITS.description)}   `
      expect(validatePlace({ ...valid, description: padded }).ok).toBe(true)
    })
  })

  it('reports every invalid field at once', () => {
    const result = validatePlace({ name: ' ', category: 'mall', description: 'a'.repeat(300) })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['category', 'description', 'name'])
  })

  it('reports only the invalid fields', () => {
    const result = validatePlace({ ...valid, name: '' })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors).toEqual({ name: expect.any(String) })
  })
})

describe('PLACE_LIMITS', () => {
  it('matches the database constraints', () => {
    expect(PLACE_LIMITS).toEqual({ name: 80, description: 280 })
  })
})

describe('charCount', () => {
  it('counts code points', () => {
    expect(charCount('')).toBe(0)
    expect(charCount('abc')).toBe(3)
    expect(charCount('😀')).toBe(1)
    expect(charCount('ñ')).toBe(1)
  })
})
