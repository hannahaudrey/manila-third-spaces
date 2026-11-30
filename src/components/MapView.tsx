import { useEffect } from 'react'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { CATEGORY_COLORS } from '../lib/categories'
import { DEFAULT_ZOOM, MANILA_CENTER, OSM_ATTRIBUTION, OSM_TILE_URL } from '../lib/map'
import type { Place } from '../lib/types'

type MapViewProps = {
  places: Place[]
  selectedId: string | null
  /** Called when a pin is clicked (PRD M3). */
  onSelect: (placeId: string) => void
  /** Called when empty map is clicked. Used by "add a place" (PRD A1). */
  onMapClick?: (lat: number, lng: number) => void
  /** Temporary pin for a place being added (PRD A1, A5). */
  draftLocation?: { lat: number; lng: number } | null
  /** Pixels at the bottom of the map hidden by an overlay (the phone bottom sheet). */
  bottomInset?: number
}

const PIN_RADIUS = 8
const SELECTED_RADIUS = 11

export function MapView({ places, selectedId, onSelect, onMapClick, draftLocation, bottomInset = 0 }: MapViewProps) {
  const selected = selectedId ? places.find((p) => p.id === selectedId) : undefined

  return (
    <MapContainer
      center={MANILA_CENTER}
      zoom={DEFAULT_ZOOM}
      preferCanvas
      className="h-full w-full"
      aria-label="Map of third spaces in Manila"
    >
      <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} maxZoom={19} />

      {places.map((place) => {
        const isSelected = place.id === selectedId
        return (
          <CircleMarker
            key={place.id}
            center={[place.lat, place.lng]}
            radius={isSelected ? SELECTED_RADIUS : PIN_RADIUS}
            pathOptions={{
              fillColor: CATEGORY_COLORS[place.category],
              fillOpacity: 1,
              color: isSelected ? '#1c1917' : '#ffffff',
              weight: isSelected ? 3 : 2,
            }}
            // Keep pin clicks from also counting as a click on the empty map.
            bubblingMouseEvents={false}
            eventHandlers={{ click: () => onSelect(place.id) }}
          />
        )
      })}

      {draftLocation && (
        <CircleMarker
          center={[draftLocation.lat, draftLocation.lng]}
          radius={SELECTED_RADIUS}
          pathOptions={{ fillColor: '#ffffff', fillOpacity: 1, color: '#1c1917', weight: 3, dashArray: '4 3' }}
          bubblingMouseEvents={false}
          interactive={false}
        />
      )}

      {onMapClick && <MapClickHandler onMapClick={onMapClick} />}
      <PanToSelected target={selected ? [selected.lat, selected.lng] : null} bottomInset={bottomInset} />
    </MapContainer>
  )
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng.lat, e.latlng.lng) })
  return null
}

/**
 * Pans to the selected place if it's off-screen or hidden behind the bottom sheet,
 * centering it in the part of the map that's still visible.
 */
function PanToSelected({ target, bottomInset }: { target: [number, number] | null; bottomInset: number }) {
  const map = useMap()
  const lat = target?.[0]
  const lng = target?.[1]
  useEffect(() => {
    if (lat == null || lng == null) return
    const size = map.getSize()
    const visibleHeight = Math.max(size.y - bottomInset, 0)
    const margin = 40
    const point = map.latLngToContainerPoint([lat, lng])
    const inView =
      point.x >= margin && point.x <= size.x - margin && point.y >= margin && point.y <= visibleHeight - margin
    if (inView) return
    map.panBy([point.x - size.x / 2, point.y - visibleHeight / 2])
  }, [map, lat, lng, bottomInset])
  return null
}
