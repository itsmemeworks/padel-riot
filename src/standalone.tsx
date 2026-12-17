// Single-file fictional edition. There is no live launcher or session client.
import { createRoot } from 'react-dom/client'
import { Routes } from './Routes'
import { Demo } from './Demo'
import './index.css'
createRoot(document.getElementById('root')!).render(
  <Routes>{(route) => <Demo path={route.slice(5)} />}</Routes>,
)
