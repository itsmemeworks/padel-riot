import { useEffect, useState, lazy, Suspense } from 'react'
import { Landing } from './Landing'
const App = lazy(() => import('./App'))
export function Root() {
  const [route, set] = useState('')
  useEffect(() => {
    const onHash = () => set(location.hash.slice(1))
    window.addEventListener('hashchange', onHash)
    onHash()
    return () => window.removeEventListener('hashchange', onHash)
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
  return (
    <Suspense fallback={<div className="app-loader">Opening Padel Riot…</div>}>
      <App route={route} />
    </Suspense>
  )
}
