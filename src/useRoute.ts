import { useLayoutEffect, useRef, useState } from 'react'
import { useLanguage } from './language'
import { followFragment, routeEvent } from './navigation'

// Keep back/forward navigation and secret handling identical in both apps.
export function useRoute(defaultRoute: string, allow?: (path: string) => boolean) {
  // Re-render the route without remounting a form, replay or demo session.
  useLanguage()
  // A cold link should never show the marketing page while the app loads.
  const [route, set] = useState(() =>
    typeof document !== 'undefined' && (!!defaultRoute || !!location.hash) ? 'opening' : '',
  )
  const started = useRef(false)
  useLayoutEffect(() => {
    const onHash = (event?: Event) => {
      // A fragment visit can dispatch popstate, then hashchange. Once a private
      // URL has been scrubbed, the second event belongs to a superseded URL.
      if (event instanceof HashChangeEvent && event.newURL !== location.href) return
      const path = location.hash.slice(1) || defaultRoute
      if (allow && !allow(path)) {
        history.replaceState({}, '', location.pathname + '#top')
        set('top')
      } else {
        // Erase private fragments before the first paint, even on a slow app
        // download. The original route lives only in this tab’s React state.
        if (!allow && /^(join|device|recover|setup)\//.test(path)) {
          history.replaceState({}, '', location.pathname + '#access')
        }
        set(path)
      }
    }
    document.addEventListener('click', followFragment)
    window.addEventListener(routeEvent, onHash)
    window.addEventListener('popstate', onHash)
    window.addEventListener('hashchange', onHash)
    // Strict Mode may reattach listeners after the initial URL was scrubbed.
    if (!started.current) {
      started.current = true
      onHash()
    }
    return () => {
      document.removeEventListener('click', followFragment)
      window.removeEventListener(routeEvent, onHash)
      window.removeEventListener('popstate', onHash)
      window.removeEventListener('hashchange', onHash)
    }
  }, [defaultRoute, allow])
  return route
}
