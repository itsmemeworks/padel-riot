import React from 'react'
import { createRoot } from 'react-dom/client'
import { Root } from './Root'
import { prepareLanguage } from './language'
import './index.css'
void prepareLanguage().then(() => {
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Root />
    </React.StrictMode>,
  )
})
