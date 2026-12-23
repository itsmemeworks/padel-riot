import { tr } from './language'
import { lazy, Suspense } from 'react'
import { useRoute } from './useRoute'
import { landingSection } from './navigation'

const App = lazy(() => import('./App'))
const Landing = lazy(async () => ({ default: (await import('./Routes')).Destination }))

export function Root() {
  const route = useRoute(document.documentElement.dataset.install === 'single' ? 'start' : '')
  if (route === 'opening') return <div className="app-loader">{tr('Opening your clubhouse…')}</div>
  return (
    <Suspense fallback={<div className="app-loader">{tr('Opening Padel Riot…')}</div>}>
      {landingSection(route) ? <Landing route={route} /> : <App route={route} />}
    </Suspense>
  )
}
