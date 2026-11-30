import type { ReactNode } from 'react'

type SidebarProps = {
  label: string
  children: ReactNode
}

// Desktop (>= md) panel container: a fixed 380 px column left of the map.
export function Sidebar({ label, children }: SidebarProps) {
  return (
    <aside
      aria-label={label}
      className="w-[380px] shrink-0 overflow-y-auto overscroll-contain border-r border-stone-200 bg-white"
    >
      {children}
    </aside>
  )
}
