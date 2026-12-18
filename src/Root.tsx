import { tr } from './language'
import { lazy, Suspense } from 'react'
import { Routes } from './Routes'
const App = lazy(() => import('./App'))
export function Root() {
  return (
    <Routes>
      {(route) => (
        <Suspense fallback={<div className="app-loader">{tr('Opening Padel Riot…')}</div>}>
          <App route={route} />
        </Suspense>
      )}
    </Routes>
  )
}
