import { useCallback, useReducer, useState } from 'react'
import { BottomSheet } from './components/BottomSheet'
import { MapPlaceholder } from './components/MapPlaceholder'
import { PanelContent } from './components/PanelContent'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { useEscapeKey } from './hooks/useEscapeKey'
import { useMediaQuery } from './hooks/useMediaQuery'
import { INITIAL_PANEL, panelReducer, panelTitle } from './lib/panel'

// Tailwind's `md` breakpoint.
const DESKTOP_QUERY = '(min-width: 768px)'
const PANEL_LABEL = 'Places panel'

function App() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [panel, dispatch] = useReducer(panelReducer, INITIAL_PANEL)
  const [sheetExpanded, setSheetExpanded] = useState(false)

  // Opening a place or the add form expands the phone sheet so it is visible.
  const [prevPanel, setPrevPanel] = useState(panel)
  if (panel !== prevPanel) {
    setPrevPanel(panel)
    if (panel.kind !== 'list') setSheetExpanded(true)
  }

  const showList = useCallback(() => dispatch({ type: 'showList' }), [])
  useEscapeKey(showList)

  // Rendered in exactly one container. The state lives here, so it survives
  // switching between the sidebar and the bottom sheet on resize.
  const content = <PanelContent state={panel} onBack={showList} />

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-stone-50 text-stone-900">
      <TopBar />
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {isDesktop && <Sidebar label={PANEL_LABEL}>{content}</Sidebar>}
        <main className="relative min-w-0 flex-1">
          <MapPlaceholder />
        </main>
        {!isDesktop && (
          <BottomSheet
            label={PANEL_LABEL}
            summary={panelTitle(panel)}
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
