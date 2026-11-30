import { useCallback, useSyncExternalStore } from 'react'

// Subscribes to a CSS media query. It reads synchronously on the first render,
// so the right layout is used from first paint (no layout shift).
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}
