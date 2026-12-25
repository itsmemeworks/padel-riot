// Single-file fictional edition. There is no live launcher or session client.
import { createRoot } from 'react-dom/client'
import { Routes } from './Routes'
import { Demo } from './Demo'
import { prepareLanguage } from './language'
import './index.css'
void prepareLanguage().then(() => {
  createRoot(document.getElementById('root')!).render(
    <Routes>{(route) => <Demo path={route.slice(5)} />}</Routes>,
  )
})
