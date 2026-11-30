import { useCallback, useMemo, useReducer, useState } from 'react'
import { createPlace } from './api/places'
import { createReview } from './api/reviews'
import { AddPlaceForm } from './components/AddPlaceForm'
import { BottomSheet, type SheetSnap } from './components/BottomSheet'
import { MapLegend } from './components/MapLegend'
import { MapView } from './components/MapView'
import { PlacePanel } from './components/PlacePanel'
import { ReviewForm } from './components/ReviewForm'
import { PlaceList } from './components/PlaceList'
import { Sidebar } from './components/Sidebar'
import { StatusBanner } from './components/StatusBanner'
import { TopBar } from './components/TopBar'
import { useEscapeKey } from './hooks/useEscapeKey'
import { useMediaQuery } from './hooks/useMediaQuery'
import { usePlaces } from './hooks/usePlaces'
import { useReviews } from './hooks/useReviews'
import { INITIAL_PANEL, panelReducer, panelTitle } from './lib/panel'
import type { ValidPlace } from './lib/placeValidation'
import { applyNewRating } from './lib/ratings'
import type { ReviewValue } from './lib/reviewValidation'
import { sortPlaces } from './lib/sort'

// Tailwind's `md` breakpoint.
const DESKTOP_QUERY = '(min-width: 768px)'
const PANEL_LABEL = 'Places panel'

function App() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [panel, dispatch] = useReducer(panelReducer, INITIAL_PANEL)
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>('collapsed')
  const { places, loading, error, reload, upsertPlace } = usePlaces()
  const [errorDismissed, setErrorDismissed] = useState(false)
  const selectedId = panel.kind === 'place' ? panel.placeId : null
  const selectedPlace = selectedId ? places.find((p) => p.id === selectedId) : undefined
  const reviews = useReviews(selectedPlace ? selectedPlace.id : null)

  // On phones, opening a place shows the sheet at half height so the selected
  // pin stays visible above it; the add form opens at full height.
  // The list highlights the last opened place, so "Back to list" keeps your spot (PRD M3).
  const [prevPanel, setPrevPanel] = useState(panel)
  const [lastPlaceId, setLastPlaceId] = useState<string | null>(null)
  if (panel !== prevPanel) {
    setPrevPanel(panel)
    if (panel.kind === 'place') setSheetSnap('half')
    if (panel.kind === 'add') setSheetSnap('full')
    if (panel.kind === 'place') setLastPlaceId(panel.placeId)
  }

  const showList = useCallback(() => dispatch({ type: 'showList' }), [])
  useEscapeKey(showList)
  const openPlace = useCallback((placeId: string) => dispatch({ type: 'openPlace', placeId }), [])
  // Save a review, then update the list and the place's average right away (PRD R2).
  // Errors propagate so the form can keep its input and show them (PRD R3).
  const { addReview } = reviews
  const submitReview = useCallback(
    async (value: ReviewValue) => {
      if (!selectedPlace) return
      const review = await createReview({ placeId: selectedPlace.id, ...value })
      addReview(review)
      upsertPlace({ ...selectedPlace, ...applyNewRating(selectedPlace, review.rating) })
    },
    [selectedPlace, addReview, upsertPlace],
  )
  // Clicking empty map starts adding a place there; clicking again moves the
  // temporary pin and keeps what was typed (PRD A1).
  const startAdd = useCallback((lat: number, lng: number) => dispatch({ type: 'startAdd', lat, lng }), [])
  const draftLat = panel.kind === 'add' ? panel.lat : null
  const draftLng = panel.kind === 'add' ? panel.lng : null
  const draftLocation = useMemo(
    () => (draftLat != null && draftLng != null ? { lat: draftLat, lng: draftLng } : null),
    [draftLat, draftLng],
  )
  const submitPlace = useCallback(
    async (value: ValidPlace) => {
      if (!draftLocation) return
      const place = await createPlace({ ...value, ...draftLocation })
      upsertPlace(place)
      openPlace(place.id) // the temporary pin becomes the real one, selected (PRD A4)
    },
    [draftLocation, upsertPlace, openPlace],
  )
  const retry = useCallback(() => {
    setErrorDismissed(false)
    reload()
  }, [reload])

  // Rendered in exactly one container. The state lives here, so it survives
  // switching between the sidebar and the bottom sheet on resize.
  const sortedPlaces = useMemo(() => sortPlaces(places), [places])
  let content
  if (panel.kind === 'place' && selectedPlace) {
    content = (
      <PlacePanel
        place={selectedPlace}
        reviews={reviews.reviews}
        loading={reviews.loading}
        error={reviews.error}
        onRetry={reviews.retry}
        onClose={showList}
      >
        {/* Keyed by place so a half-written review doesn't carry over to another place. */}
        <ReviewForm key={selectedPlace.id} onSubmit={submitReview} />
      </PlacePanel>
    )
  } else if (panel.kind === 'add') {
    // Cancel, Escape, or Back returns to the list, which clears the temporary pin (PRD A5).
    content = <AddPlaceForm lat={panel.lat} lng={panel.lng} onSubmit={submitPlace} onCancel={showList} />
  } else {
    // The list, also used if a selected place isn't loaded (yet).
    content = <PlaceList places={sortedPlaces} selectedId={lastPlaceId} onSelect={openPlace} loading={loading} />
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-stone-50 text-stone-900">
      <TopBar />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {isDesktop && <Sidebar label={PANEL_LABEL}>{content}</Sidebar>}
        {/* isolate: keeps Leaflet's internal z-indexes from covering the bottom sheet. */}
        <main className="relative isolate min-w-0 flex-1">
          <MapView
            places={places}
            selectedId={selectedId}
            onSelect={openPlace}
            onMapClick={startAdd}
            draftLocation={draftLocation}
            bottomInset={!isDesktop && sheetSnap === 'half' ? Math.round(window.innerHeight * 0.5) : 0}
          />
          {/* Overlays sit above Leaflet's panes (z-index up to 1000). */}
          <div className="pointer-events-none absolute inset-x-0 top-3 z-[1000] flex justify-center px-3">
            {loading && <StatusBanner kind="loading" message="Loading places…" />}
            {error && !errorDismissed && (
              <StatusBanner
                kind="error"
                message="Couldn't load places."
                onRetry={retry}
                onDismiss={() => setErrorDismissed(true)}
              />
            )}
          </div>
          <div className="pointer-events-none absolute right-3 top-3 z-[1000] w-36">
            <MapLegend defaultOpen={isDesktop} />
          </div>
        </main>
        {!isDesktop && (
          <BottomSheet
            label={PANEL_LABEL}
            summary={
              panel.kind === 'list' && !loading
                ? `${places.length} ${places.length === 1 ? 'place' : 'places'}`
                : panelTitle(panel)
            }
            snap={sheetSnap}
            onSnapChange={setSheetSnap}
          >
            {content}
          </BottomSheet>
        )}
      </div>
    </div>
  )
}

export default App
