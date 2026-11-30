import { describe, expect, it } from 'vitest'
import { CATEGORIES, CATEGORY_COLORS, CATEGORY_LABELS, isCategory } from './categories'

describe('categories', () => {
  it('has a label and color for every category', () => {
    for (const c of CATEGORIES) {
      expect(CATEGORY_LABELS[c]).toBeTruthy()
      expect(CATEGORY_COLORS[c]).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('recognizes valid categories only', () => {
    expect(isCategory('cafe')).toBe(true)
    expect(isCategory('mall')).toBe(false)
  })
})
