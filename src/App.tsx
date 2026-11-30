import { useCallback, useMemo, useReducer, useState } from 'react'
import { BottomSheet } from './components/BottomSheet'
import { MapLegend } from './components/MapLegend'
import { MapView } from './components/MapView'
import { PanelContent } from './components/PanelContent'
import { PlaceList } from './components/PlaceList'
import { Sidebar } from './components/Sidebar'
import { StatusBanner } from './components/StatusBanner'
import { TopBar } from './components/TopBar'
import { useEscapeKey } from './hooks/useEscapeKey'
import { useMediaQuery } from './hooks/useMediaQuery'
import { usePlaces } from './hooks/usePlaces'
import { INITIAL_PANEL, panelReducer, panelTitle } from './lib/panel'
import { sortPlaces } from './lib/sort'

// Tailwind's `md` breakpoint.
const DESKTOP_QUERY = '(min-width: 768px)'
const PANEL_LABEL = 'Places panel'

function App() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [panel, dispatch] = useReducer(panelReducer, INITIAL_PANEL)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const { places, loading, error, reload } = usePlaces()
  const [errorDismissed, setErrorDismissed] = useState(false)
  const selectedId = panel.kind === 'place' ? panel.placeId : null

  // Opening a place or the add form expands the phone sheet so it is visible.
  // The list highlights the last opened place, so "Back to list" keeps your spot (PRD M3).
  const [prevPanel, setPrevPanel] = useState(panel)
  const [lastPlaceId, setLastPlaceId] = useState<string | null>(null)
  if (panel !== prevPanel) {
    setPrevPanel(panel)
    if (panel.kind !== 'list') setSheetExpanded(true)
    if (panel.kind === 'place') setLastPlaceId(panel.placeId)
  }

  const showList = useCallback(() => dispatch({ type: 'showList' }), [])
  useEscapeKey(showList)
  const openPlace = useCallback((placeId: string) => dispatch({ type: 'openPlace', placeId }), [])
  const retry = useCallback(() => {
    setErrorDismissed(false)
    reload()
  }, [reload])

  // Rendered in exactly one container. The state lives here, so it survives
  // switching between the sidebar and the bottom sheet on resize.
  const sortedPlaces = useMemo(() => sortPlaces(places), [places])
  const content =
    panel.kind === 'list' ? (
      <PlaceList places={sortedPlaces} selectedId={lastPlaceId} onSelect={openPlace} loading={loading} />
    ) : (
      <PanelContent state={panel} onBack={showList} />
    )

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-stone-50 text-stone-900">
      <TopBar />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {isDesktop && <Sidebar label={PANEL_LABEL}>{content}</Sidebar>}
        {/* isolate: keeps Leaflet's internal z-indexes from covering the bottom sheet. */}
        <main className="relative isolate min-w-0 flex-1">
          <MapView places={places} selectedId={selectedId} onSelect={openPlace} />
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
            expanded={sheetExpanded}
            onExpandedChange={setSheetExpanded}
          >
            {content}
          </BottomSheet>
        )}
      </div>
    </div>
  )
}

export default App
