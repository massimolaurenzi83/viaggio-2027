import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from './router'
import { SessioneProvider } from './lib/SessioneContext'
import ErroreRadice from './componenti/ErroreRadice'
import './stile.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErroreRadice>
      <SessioneProvider>
        <RouterProvider router={router} />
      </SessioneProvider>
    </ErroreRadice>
  </StrictMode>,
)
