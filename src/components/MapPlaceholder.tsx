// Stand-in for the Leaflet map. Ticket #7 replaces this with `MapView`.
// It fills its parent, so the map area has a fixed size from first paint.
export function MapPlaceholder() {
  return (
    <div
      role="img"
      aria-label="Map"
      className="flex h-full w-full items-center justify-center bg-stone-100 text-sm text-stone-400"
    >
      Map
    </div>
  )
}
