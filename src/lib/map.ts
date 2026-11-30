import type { LatLngTuple } from 'leaflet'

/** Manila City Hall area: the default map center (PRD M1). */
export const MANILA_CENTER: LatLngTuple = [14.5995, 120.9842]
/** Shows most of Metro Manila on a phone and all of it on desktop. */
export const DEFAULT_ZOOM = 12

export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
