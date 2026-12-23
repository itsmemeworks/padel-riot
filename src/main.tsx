import './installPrompt'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Root } from './Root'
import { prepareLanguage, tr } from './language'
import './index.css'
function failed() {
  window.dispatchEvent(new Event('riot:load-error'))
}
class LoadBoundary extends React.Component<{ children: React.ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    failed()
  }
  render() {
    return this.state.failed ? (
      <main role="alert">
        <h1>{tr('Padel Riot couldn’t open.')}</h1>
        <button type="button" onClick={() => location.reload()}>
          {tr('Reload app')}
        </button>
      </main>
    ) : (
      this.props.children
    )
  }
}
void prepareLanguage()
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <React.StrictMode>
        <LoadBoundary>
          <Root />
        </LoadBoundary>
      </React.StrictMode>,
    )
  })
  .catch(failed)
