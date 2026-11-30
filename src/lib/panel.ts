// What the side panel (desktop sidebar or phone bottom sheet) is showing.
export type PanelState =
  | { kind: 'list' }
  | { kind: 'place'; placeId: string }
  | { kind: 'add'; lat: number; lng: number }

export type PanelAction =
  | { type: 'showList' }
  | { type: 'openPlace'; placeId: string }
  | { type: 'startAdd'; lat: number; lng: number }

export const INITIAL_PANEL: PanelState = { kind: 'list' }

export function panelReducer(state: PanelState, action: PanelAction): PanelState {
  switch (action.type) {
    case 'showList':
      // Return the same object when nothing changes so React can skip a re-render.
      return state.kind === 'list' ? state : INITIAL_PANEL
    case 'openPlace':
      if (state.kind === 'place' && state.placeId === action.placeId) return state
      return { kind: 'place', placeId: action.placeId }
    case 'startAdd':
      if (state.kind === 'add' && state.lat === action.lat && state.lng === action.lng) return state
      return { kind: 'add', lat: action.lat, lng: action.lng }
  }
}

// One-line summary shown in the collapsed bottom sheet.
export function panelTitle(state: PanelState): string {
  switch (state.kind) {
    case 'list':
      return 'Places'
    case 'place':
      return 'Place details'
    case 'add':
      return 'Add a place'
  }
}
