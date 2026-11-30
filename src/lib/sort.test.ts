import { describe, expect, it } from 'vitest'
import { sortPlaces } from './sort'
import type { Place } from './types'

let nextId = 0
function place(name: string, avgRating: number | null, reviewCount = avgRating === null ? 0 : 1): Place {
  nextId += 1
  return {
    id: `p${nextId}`,
    name,
    category: 'cafe',
    description: null,
    lat: 14.6,
    lng: 121,
    createdAt: '2026-01-01T00:00:00Z',
    avgRating,
    reviewCount,
  }
}

const names = (places: Place[]) => places.map((p) => p.name)

describe('sortPlaces', () => {
  it('returns an empty array for no places', () => {
    expect(sortPlaces([])).toEqual([])
  })

  it('returns a new array and does not mutate the input', () => {
    const input = [place('B', 3), place('A', 5)]
    const snapshot = [...input]
    const result = sortPlaces(input)
    expect(result).not.toBe(input)
    expect(input).toEqual(snapshot)
  })

  it('puts the highest average rating first', () => {
    const result = sortPlaces([place('Low', 2.1), place('High', 4.8), place('Mid', 3.5)])
    expect(names(result)).toEqual(['High', 'Mid', 'Low'])
  })

  it('breaks rating ties by review count, most first', () => {
    const result = sortPlaces([place('Few', 4.5, 2), place('Many', 4.5, 30), place('Some', 4.5, 10)])
    expect(names(result)).toEqual(['Many', 'Some', 'Few'])
  })

  it('breaks rating and count ties by name', () => {
    const result = sortPlaces([place('Cafe C', 4, 5), place('Cafe A', 4, 5), place('Cafe B', 4, 5)])
    expect(names(result)).toEqual(['Cafe A', 'Cafe B', 'Cafe C'])
  })

  it('compares names ignoring case and accents', () => {
    const result = sortPlaces([place('charlie', 4, 1), place('Bravo', 4, 1), place('Álpha', 4, 1)])
    expect(names(result)).toEqual(['Álpha', 'Bravo', 'charlie'])
  })

  it('ranks rating above review count', () => {
    const result = sortPlaces([place('Popular', 4.2, 100), place('Best', 4.3, 1)])
    expect(names(result)).toEqual(['Best', 'Popular'])
  })

  it('puts places with no reviews last, sorted by name', () => {
    const result = sortPlaces([
      place('Zeta', null),
      place('Rated low', 1),
      place('alpha', null),
      place('Rated high', 5),
      place('Mango', null),
    ])
    expect(names(result)).toEqual(['Rated high', 'Rated low', 'alpha', 'Mango', 'Zeta'])
  })

  it('ranks a 1-star place above an unrated one', () => {
    const result = sortPlaces([place('Unrated', null), place('One star', 1, 1)])
    expect(names(result)).toEqual(['One star', 'Unrated'])
  })

  it('handles a list where no place has reviews', () => {
    const result = sortPlaces([place('C', null), place('A', null), place('B', null)])
    expect(names(result)).toEqual(['A', 'B', 'C'])
  })

  it('handles a single place', () => {
    const only = place('Only', 3)
    expect(sortPlaces([only])).toEqual([only])
  })

  it('keeps every place', () => {
    const input = [place('A', 3), place('B', null), place('C', 4.5), place('D', 3)]
    const result = sortPlaces(input)
    expect(result).toHaveLength(input.length)
    expect(new Set(result.map((p) => p.id))).toEqual(new Set(input.map((p) => p.id)))
  })

  it('applies all rules together', () => {
    const result = sortPlaces([
      place('Unrated B', null),
      place('Four few B', 4, 2),
      place('Five', 5, 1),
      place('Four many', 4, 9),
      place('Unrated A', null),
      place('Four few A', 4, 2),
    ])
    expect(names(result)).toEqual([
      'Five',
      'Four many',
      'Four few A',
      'Four few B',
      'Unrated A',
      'Unrated B',
    ])
  })
})
