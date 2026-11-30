import type { PanelState } from '../lib/panel'

type PanelContentProps = {
  state: PanelState
  // Returns to the list. Shown as a back button on the place and add panels.
  onBack: () => void
}

// Placeholder content for each panel kind. Later tickets swap in the real
// list, place panel, and add form.
export function PanelContent({ state, onBack }: PanelContentProps) {
  if (state.kind === 'list') {
    return <p className="p-4 text-stone-600">Places will appear here</p>
  }

  return (
    <div className="p-4">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 mb-2 flex min-h-11 min-w-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
      >
        <span aria-hidden="true">&larr;</span> Back to list
      </button>
      {state.kind === 'place' ? (
        <p className="text-stone-800">Place {state.placeId}</p>
      ) : (
        <p className="text-stone-800">
          Add a place at {state.lat}, {state.lng}
        </p>
      )}
    </div>
  )
}
