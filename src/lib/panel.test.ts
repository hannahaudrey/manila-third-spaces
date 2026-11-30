import { describe, expect, it } from 'vitest'
import { INITIAL_PANEL, panelReducer, panelTitle, type PanelState } from './panel'

describe('panelReducer', () => {
  it('starts on the list', () => {
    expect(INITIAL_PANEL).toEqual({ kind: 'list' })
  })

  it('opens a place', () => {
    expect(panelReducer(INITIAL_PANEL, { type: 'openPlace', placeId: 'abc' })).toEqual({
      kind: 'place',
      placeId: 'abc',
    })
  })

  it('switches between places', () => {
    const place: PanelState = { kind: 'place', placeId: 'abc' }
    expect(panelReducer(place, { type: 'openPlace', placeId: 'xyz' })).toEqual({
      kind: 'place',
      placeId: 'xyz',
    })
  })

  it('starts adding a place at a location', () => {
    const place: PanelState = { kind: 'place', placeId: 'abc' }
    expect(panelReducer(place, { type: 'startAdd', lat: 14.6, lng: 121.0 })).toEqual({
      kind: 'add',
      lat: 14.6,
      lng: 121.0,
    })
  })

  it('returns to the list from any state', () => {
    const states: PanelState[] = [
      { kind: 'place', placeId: 'abc' },
      { kind: 'add', lat: 14.6, lng: 121.0 },
    ]
    for (const s of states) {
      expect(panelReducer(s, { type: 'showList' })).toEqual({ kind: 'list' })
    }
  })

  it('returns the same object when nothing changes', () => {
    const list: PanelState = { kind: 'list' }
    expect(panelReducer(list, { type: 'showList' })).toBe(list)
    const place: PanelState = { kind: 'place', placeId: 'abc' }
    expect(panelReducer(place, { type: 'openPlace', placeId: 'abc' })).toBe(place)
    const add: PanelState = { kind: 'add', lat: 1, lng: 2 }
    expect(panelReducer(add, { type: 'startAdd', lat: 1, lng: 2 })).toBe(add)
  })
})

describe('panelTitle', () => {
  it('has a summary for each kind', () => {
    expect(panelTitle({ kind: 'list' })).toBe('Places')
    expect(panelTitle({ kind: 'place', placeId: 'abc' })).toBe('Place details')
    expect(panelTitle({ kind: 'add', lat: 1, lng: 2 })).toBe('Add a place')
  })
})
