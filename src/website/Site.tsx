// The website's addresses: the page and its sections here, the demo and the
// installer wherever showcase.tsx keeps them.
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { routeEvent } from '../navigation'
import { useRoute } from '../useRoute'
import { pairIn } from './linked'
import { sceneFor } from './scenes'
import { Website, type Arrival } from './Website'

const onPage = (path: string) => (path.startsWith('numbers/') ? !!pairIn(path) : !!sceneFor(path))
const allowed = (path: string) =>
  onPage(path) || /^demo(?:\/.*)?$/.test(path) || /^install(?:\/cloudflare)?$/.test(path)

/** What a visitor had already done to the static page before the scripts arrived. */
export type Early = { y: number; menuOpen: boolean }

export function Site({ early, children }: { early: Early; children: (route: string) => ReactNode }) {
  // How the last change of address happened. Registered before useRoute, so it
  // is up to date by the time the new route renders.
  const how = useRef<'load' | 'link' | 'travel' | 'other'>('load')
  useLayoutEffect(() => {
    // The offline organiser kit still owns both rehearsal routes. Rewrite old
    // site bookmarks before useRoute reads them, including history traversal.
    const setupBookmark = () => {
      if (location.hash === '#install/practice' || location.hash === '#demo/setup')
        history.replaceState(history.state, '', '#install')
    }
    setupBookmark()
    const visited = (event: Event) => {
      setupBookmark()
      how.current = event instanceof CustomEvent && event.detail === 'link' ? 'link' : 'other'
      // A new entry starts out with a copy of the last one's scroll position.
      const { y, ...rest } = (history.state ?? {}) as { y?: number }
      if (y !== undefined) history.replaceState(rest, '')
    }
    const travelled = () => {
      setupBookmark()
      how.current = 'travel'
    }
    addEventListener(routeEvent, visited)
    addEventListener('popstate', travelled)
    return () => {
      removeEventListener(routeEvent, visited)
      removeEventListener('popstate', travelled)
    }
  }, [])
  const route = useRoute('', allowed)
  const arrival = useMemo((): Arrival => {
    if (route === 'opening') return { route }
    const y: unknown = history.state?.y
    if (how.current === 'load')
      return { route, y: early.y > 0 ? early.y : undefined, menuOpen: early.menuOpen }
    if (how.current === 'link') return { route, clicked: true }
    return { route, y: how.current === 'travel' && typeof y === 'number' ? y : undefined }
  }, [route, early])
  if (route === 'opening') return null
  return onPage(route) ? <Website arrival={arrival} /> : children(route)
}
