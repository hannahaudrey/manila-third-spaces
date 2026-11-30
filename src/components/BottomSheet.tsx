import { useId, useRef, useState, type PointerEvent, type ReactNode } from 'react'

// Height of the visible part when collapsed: the handle with its one-line summary.
const PEEK_PX = 64
// Pointer movement (px) before a press on the handle counts as a drag, not a tap.
const DRAG_THRESHOLD_PX = 6

type BottomSheetProps = {
  label: string
  // One-line summary shown next to the handle, visible even when collapsed.
  summary: string
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  children: ReactNode
}

type Drag = {
  startY: number
  base: number // translateY (px) when the drag started
  max: number // translateY (px) of the collapsed position
  moved: boolean
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

// Phone (< md) panel container: a sheet over the map that is collapsed to a
// handle or expanded to 85% of the viewport. Tap the handle to toggle, or drag
// it and release to snap to the nearest state.
export function BottomSheet({ label, summary, expanded, onExpandedChange, children }: BottomSheetProps) {
  const contentId = useId()
  const sheetRef = useRef<HTMLElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const suppressClickRef = useRef(false)
  const [dragOffset, setDragOffset] = useState<number | null>(null)

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !sheetRef.current) return
    suppressClickRef.current = false
    const max = Math.max(sheetRef.current.offsetHeight - PEEK_PX, 0)
    dragRef.current = { startY: event.clientY, base: expanded ? 0 : max, max, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag) return
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.abs(dy) < DRAG_THRESHOLD_PX) return
    drag.moved = true
    setDragOffset(clamp(drag.base + dy, 0, drag.max))
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    dragRef.current = null
    // A press without movement is a tap: the click handler toggles.
    if (!drag?.moved) return
    suppressClickRef.current = true
    const offset = clamp(drag.base + event.clientY - drag.startY, 0, drag.max)
    setDragOffset(null)
    onExpandedChange(offset < drag.max / 2)
  }

  function onPointerCancel() {
    dragRef.current = null
    setDragOffset(null)
  }

  function onClick() {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    onExpandedChange(!expanded)
  }

  const dragging = dragOffset !== null
  const transform = dragging
    ? `translateY(${dragOffset}px)`
    : expanded
      ? 'translateY(0)'
      : `translateY(calc(100% - ${PEEK_PX}px))`

  return (
    <aside
      ref={sheetRef}
      aria-label={label}
      style={{ transform }}
      className={`absolute inset-x-0 bottom-0 z-10 flex h-[85dvh] max-h-full flex-col rounded-t-2xl border-t border-stone-200 bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.08)] will-change-transform ${
        dragging ? '' : 'transition-transform duration-300 ease-out motion-reduce:transition-none'
      }`}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        className="flex h-16 w-full shrink-0 cursor-grab touch-none select-none flex-col items-center justify-center gap-2 rounded-t-2xl px-4 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-stone-900"
      >
        <span aria-hidden="true" className="h-1.5 w-10 rounded-full bg-stone-300" />
        <span className="w-full truncate text-center text-sm font-semibold text-stone-900">
          {summary}
        </span>
      </button>
      <div
        id={contentId}
        inert={!expanded}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"
      >
        {children}
      </div>
    </aside>
  )
}
