import { useSyncExternalStore, useMemo } from 'react'

export function useWidth(px: number) {
  return useMediaQuery('(min-width: ' + px + 'px)')
}

export function useMediaQuery(query:string) {
  const condition = useMemo(
    () =>
      typeof window === 'undefined' || !window.matchMedia
        ? null
        : window.matchMedia(query),
    [query],
  )
  return useSyncExternalStore(
    (update) => {
      condition?.addEventListener('change', update)
      return () => condition?.removeEventListener('change', update)
    },
    () => !!condition?.matches,
    () => false,
  )
}
