import { describe, expect, it } from 'vitest'
import { CATEGORIES, type Category } from './categories'
import { filterPlaces, searchPlaces } from './filter'
import type { Place } from './types'

function place(id: string, name: string, category: Category = 'cafe'): Place {
  return {
    id,
    name,
    category,
    description: null,
    lat: 14.6,
    lng: 121,
    createdAt: '2026-01-01T00:00:00Z',
    avgRating: null,
    reviewCount: 0,
  }
}

const ALL = new Set<Category>(CATEGORIES)

const PLACES: Place[] = [
  place('1', 'Yardstick Cafe', 'cafe'),
  place('2', 'Cafe Ysabel', 'cafe'),
  place('3', 'National Library', 'library'),
  place('4', 'Rizal Park', 'park'),
  place('5', 'Commune Cafe + Bar', 'cafe'),
  place('6', 'Acceler8 Co-working', 'coworking'),
]

const ids = (places: Place[]) => places.map((p) => p.id)

describe('filterPlaces', () => {
  it('returns every place for an empty query with all categories on', () => {
    expect(filterPlaces(PLACES, { query: '', categories: ALL })).toEqual(PLACES)
  })

  it('treats a whitespace-only query as empty', () => {
    expect(filterPlaces(PLACES, { query: '   \t ', categories: ALL })).toEqual(PLACES)
  })

  it('matches partial names case-insensitively', () => {
    expect(ids(filterPlaces(PLACES, { query: 'caf', categories: ALL }))).toEqual(['1', '2', '5'])
    expect(ids(filterPlaces(PLACES, { query: 'CAF', categories: ALL }))).toEqual(['1', '2', '5'])
    expect(ids(filterPlaces(PLACES, { query: 'rIzAl', categories: ALL }))).toEqual(['4'])
  })

  it('trims the query before matching', () => {
    expect(ids(filterPlaces(PLACES, { query: '  library  ', categories: ALL }))).toEqual(['3'])
  })

  it('matches in the middle of a name', () => {
    expect(ids(filterPlaces(PLACES, { query: 'stick', categories: ALL }))).toEqual(['1'])
  })

  it('matches punctuation and digits literally', () => {
    expect(ids(filterPlaces(PLACES, { query: '+ bar', categories: ALL }))).toEqual(['5'])
    expect(ids(filterPlaces(PLACES, { query: 'r8 co-', categories: ALL }))).toEqual(['6'])
  })

  it('returns nothing when no name matches', () => {
    expect(filterPlaces(PLACES, { query: 'zzz', categories: ALL })).toEqual([])
  })

  it('keeps only places whose category is enabled', () => {
    const categories = new Set<Category>(['library', 'park'])
    expect(ids(filterPlaces(PLACES, { query: '', categories }))).toEqual(['3', '4'])
  })

  it('returns nothing when every category is off', () => {
    expect(filterPlaces(PLACES, { query: '', categories: new Set() })).toEqual([])
  })

  it('combines the query and the category filter', () => {
    const categories = new Set<Category>(['cafe'])
    expect(ids(filterPlaces(PLACES, { query: 'a', categories }))).toEqual(['1', '2', '5'])
    expect(filterPlaces(PLACES, { query: 'park', categories })).toEqual([])
  })

  it('keeps the input order', () => {
    const reversed = [...PLACES].reverse()
    expect(ids(filterPlaces(reversed, { query: 'cafe', categories: ALL }))).toEqual(['5', '2', '1'])
  })

  it('does not mutate the input', () => {
    const input = [...PLACES]
    filterPlaces(input, { query: 'cafe', categories: new Set<Category>(['cafe']) })
    expect(input).toEqual(PLACES)
  })

  it('handles an empty list', () => {
    expect(filterPlaces([], { query: 'cafe', categories: ALL })).toEqual([])
  })
})

describe('searchPlaces', () => {
  it('returns nothing for an empty or whitespace query', () => {
    expect(searchPlaces(PLACES, '')).toEqual([])
    expect(searchPlaces(PLACES, '   ')).toEqual([])
  })

  it('puts names that start with the query first, then the rest in input order', () => {
    expect(ids(searchPlaces(PLACES, 'caf'))).toEqual(['2', '1', '5'])
  })

  it('keeps input order within the prefix group', () => {
    const list = [place('a', 'Cafe B'), place('b', 'The Cafe'), place('c', 'Cafe A')]
    expect(ids(searchPlaces(list, 'cafe'))).toEqual(['a', 'c', 'b'])
  })

  it('is case-insensitive and trims the query', () => {
    expect(ids(searchPlaces(PLACES, '  NATIONAL '))).toEqual(['3'])
  })

  it('limits results to 8 by default', () => {
    const many = Array.from({ length: 12 }, (_, i) => place(String(i), `Cafe ${i}`))
    expect(ids(searchPlaces(many, 'cafe'))).toEqual(['0', '1', '2', '3', '4', '5', '6', '7'])
  })

  it('applies the limit after ranking prefix matches first', () => {
    const list = [place('a', 'The Cafe'), place('b', 'Big Cafe'), place('c', 'Cafe One')]
    expect(ids(searchPlaces(list, 'cafe', 2))).toEqual(['c', 'a'])
  })

  it('accepts a custom limit and returns nothing for a limit of 0', () => {
    expect(searchPlaces(PLACES, 'a', 1)).toHaveLength(1)
    expect(searchPlaces(PLACES, 'a', 0)).toEqual([])
  })

  it('searches every place it is given, regardless of category', () => {
    expect(ids(searchPlaces(PLACES, 'park'))).toEqual(['4'])
  })

  it('returns nothing when no name matches', () => {
    expect(searchPlaces(PLACES, 'zzz')).toEqual([])
  })
})
