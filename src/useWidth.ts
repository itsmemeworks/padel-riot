import { useSyncExternalStore, useMemo } from 'react'

export function useWidth(px: number) {
  const condition = useMemo(
    () =>
      typeof window === 'undefined' || !window.matchMedia
        ? null
        : window.matchMedia('(min-width: ' + px + 'px)'),
    [px],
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
