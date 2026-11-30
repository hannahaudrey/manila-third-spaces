import { useId, useRef, useState, type PointerEvent, type ReactNode } from 'react'

// Height of the visible part when collapsed: the handle with its one-line summary.
const PEEK_PX = 64
// Pointer movement (px) before a press on the handle counts as a drag, not a tap.
const DRAG_THRESHOLD_PX = 6
// Visible height of the half snap point, as a fraction of the viewport.
const HALF_VIEWPORT = 0.5

export type SheetSnap = 'collapsed' | 'half' | 'full'

// Tapping the handle cycles through the snap points in this order.
const NEXT_SNAP: Record<SheetSnap, SheetSnap> = {
  collapsed: 'half',
  half: 'full',
  full: 'collapsed',
}

type CommonProps = {
  label: string
  // One-line summary shown next to the handle, visible even when collapsed.
  summary: string
  children: ReactNode
}

type SnapProps = CommonProps & {
  snap: SheetSnap
  onSnapChange: (snap: SheetSnap) => void
  expanded?: never
  onExpandedChange?: never
}

// Deprecated two-state API: expanded=true is the full snap point. Kept so
// existing callers work until they switch to `snap`.
type ExpandedProps = CommonProps & {
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  snap?: never
  onSnapChange?: never
}

export type BottomSheetProps = SnapProps | ExpandedProps

type Drag = {
  startY: number
  base: number // translateY (px) when the drag started
  points: Record<SheetSnap, number> // translateY (px) of each snap point
  moved: boolean
}

// Resting position of each snap point. Half shows 50dvh of the sheet, or all of
// it if the sheet is shorter than that.
const SNAP_TRANSFORM: Record<SheetSnap, string> = {
  collapsed: `translateY(calc(100% - ${PEEK_PX}px))`,
  half: `translateY(max(0px, calc(100% - ${HALF_VIEWPORT * 100}dvh)))`,
  full: 'translateY(0)',
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function nearestSnap(points: Record<SheetSnap, number>, offset: number): SheetSnap {
  let best: SheetSnap = 'full'
  for (const snap of ['collapsed', 'half', 'full'] as const) {
    if (Math.abs(points[snap] - offset) < Math.abs(points[best] - offset)) best = snap
  }
  return best
}

// Phone (< md) panel container: a sheet over the map with three snap points:
// collapsed to the handle, half (about 50% of the viewport, so a selected pin
// stays visible above it), and full (85% of the viewport). Tap the handle to
// cycle collapsed -> half -> full -> collapsed, or drag it and release to snap
// to the nearest point.
export function BottomSheet(props: BottomSheetProps) {
  const { label, summary, children } = props
  const snap: SheetSnap =
    props.snap !== undefined ? props.snap : props.expanded ? 'full' : 'collapsed'
  function setSnap(next: SheetSnap) {
    if (props.snap !== undefined) props.onSnapChange(next)
    else props.onExpandedChange(next !== 'collapsed')
  }
  const expanded = snap !== 'collapsed'
  const contentId = useId()
  const sheetRef = useRef<HTMLElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const suppressClickRef = useRef(false)
  const [dragOffset, setDragOffset] = useState<number | null>(null)

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !sheetRef.current) return
    suppressClickRef.current = false
    const height = sheetRef.current.offsetHeight
    const collapsed = Math.max(height - PEEK_PX, 0)
    const half = clamp(height - window.innerHeight * HALF_VIEWPORT, 0, collapsed)
    const points = { collapsed, half, full: 0 }
    dragRef.current = { startY: event.clientY, base: points[snap], points, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag) return
    const dy = event.clientY - drag.startY
    if (!drag.moved && Math.abs(dy) < DRAG_THRESHOLD_PX) return
    drag.moved = true
    setDragOffset(clamp(drag.base + dy, 0, drag.points.collapsed))
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    dragRef.current = null
    // A press without movement is a tap: the click handler toggles.
    if (!drag?.moved) return
    suppressClickRef.current = true
    const offset = clamp(drag.base + event.clientY - drag.startY, 0, drag.points.collapsed)
    setDragOffset(null)
    setSnap(nearestSnap(drag.points, offset))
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
    setSnap(NEXT_SNAP[snap])
  }

  const dragging = dragOffset !== null
  const transform = dragging ? `translateY(${dragOffset}px)` : SNAP_TRANSFORM[snap]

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
