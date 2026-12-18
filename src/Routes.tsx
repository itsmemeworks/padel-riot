import { useEffect, useState, type ReactNode } from 'react'
import { Landing } from './Landing'
import { standalone } from './edition'
import { followFragment, routeEvent } from './navigation'
export function Routes({ children }: { children: (route: string) => ReactNode }) {
  const [route, set] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.install === 'single'
      ? 'opening'
      : '',
  )
  useEffect(() => {
    const onHash = (event?: Event) => {
      // A fragment visit can dispatch popstate, then hashchange. Once a private
      // URL has been scrubbed, the second event belongs to a superseded URL.
      if (event instanceof HashChangeEvent && event.newURL !== location.href) return
      const path =
        location.hash.slice(1) || (document.documentElement.dataset.install === 'single' ? 'start' : '')
      if (standalone && !/^(top|draw|numbers|replay|picks|cup|faq|demo(?:\/.*)?)?$/.test(path)) {
        history.replaceState({}, '', location.pathname + '#top')
        set('top')
      } else set(path)
    }
    document.addEventListener('click', followFragment)
    window.addEventListener(routeEvent, onHash)
    window.addEventListener('popstate', onHash)
    window.addEventListener('hashchange', onHash)
    onHash()
    return () => {
      document.removeEventListener('click', followFragment)
      window.removeEventListener(routeEvent, onHash)
      window.removeEventListener('popstate', onHash)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])
  const landing = ['', 'top', 'draw', 'numbers', 'replay', 'picks', 'cup', 'faq'].includes(route)
  useEffect(() => {
    if (landing) {
      requestAnimationFrame(() => {
        const target = document.getElementById(route || 'top')
        if (target) target.scrollIntoView()
      })
    }
  }, [route, landing])
  if (route === 'opening') return <div className="app-loader">Opening your clubhouse…</div>
  if (landing) return <Landing />
  return children(route)
}
