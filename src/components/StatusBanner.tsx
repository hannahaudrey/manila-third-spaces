type StatusBannerProps =
  | { kind: 'loading'; message: string }
  | { kind: 'error'; message: string; onRetry: () => void; onDismiss: () => void }

// Floating message over the map for loading and error states.
export function StatusBanner(props: StatusBannerProps) {
  if (props.kind === 'loading') {
    return (
      <div role="status" className="pointer-events-auto rounded-full bg-white/95 px-4 py-2 text-sm text-stone-700 shadow-md">
        {props.message}
      </div>
    )
  }
  return (
    <div
      role="alert"
      className="pointer-events-auto flex items-center gap-2 rounded-lg bg-white px-3 py-1 text-sm text-stone-800 shadow-md ring-1 ring-red-200"
    >
      <span className="py-2">{props.message}</span>
      <button
        type="button"
        onClick={props.onRetry}
        className="min-h-11 rounded-md px-3 font-medium text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
      >
        Retry
      </button>
      <button
        type="button"
        onClick={props.onDismiss}
        aria-label="Dismiss"
        className="min-h-11 min-w-11 rounded-md text-stone-500 hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
      >
        ×
      </button>
    </div>
  )
}
