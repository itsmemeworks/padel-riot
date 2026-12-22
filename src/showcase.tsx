// The public site only loads these fictional screens after an explicit visit.
// The portable, offline edition has its own single-file entry in standalone.tsx.
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Routes } from './Routes'
import { prepareLanguage, tr } from './language'
import './index.css'

const InstallGuide = lazy(async () => ({ default: (await import('./InstallGuide')).InstallGuide }))
const Demo = lazy(async () => ({ default: (await import('./Demo')).Demo }))

class Preview extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app-loader">
        <button className="btn primary" onClick={() => location.reload()}>
          {tr('Reload app')}
        </button>
      </main>
    )
  }
}
void prepareLanguage().then(() => {
  const root = document.getElementById('root')!
  createRoot(root).render(
    <Routes>
      {(route) => (
        <Preview>
          <Suspense
            fallback={
              <main className="app-loader" role="status">
                {tr('Opening your clubhouse…')}
              </main>
            }
          >
            {route === 'install' || route === 'install/practice' ? (
              <InstallGuide practice={route === 'install/practice'} />
            ) : (
              <Demo path={route.slice(5)} />
            )}
          </Suspense>
        </Preview>
      )}
    </Routes>,
  )
})
