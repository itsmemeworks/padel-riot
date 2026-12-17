import { useEffect, useState, type ReactNode } from 'react'
import { Landing } from './Landing'
import { standalone } from './edition'
import { followFragment, routeEvent } from './navigation'
export function Routes({ children }: { children: (route: string) => ReactNode }) {
  const [route, set] = useState('')
  useEffect(() => {
    const onHash = () => {
      const path = location.hash.slice(1)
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
  if (landing) return <Landing />
  return children(route)
}
