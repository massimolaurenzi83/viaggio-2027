import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from './router'
import { SessioneProvider } from './lib/SessioneContext'
import ErroreRadice from './componenti/ErroreRadice'
import './stile.css'

async function avvia() {
  let app: ReactNode = <SessioneProvider><RouterProvider router={router} /></SessioneProvider>
  // Modalità dimostrativa: solo in sviluppo con VITE_DEMO=1; nella build pubblicata questo ramo non esiste.
  if (import.meta.env.DEV && import.meta.env.VITE_DEMO === '1') {
    const [{ clientDemo, apiVotiDemo, apiItinerarioDemo }, { ApiVotiProvider }, { ApiItinerarioProvider }] = await Promise.all([
      import('./demo/demo'), import('./lib/ApiVotiContext'), import('./lib/ApiItinerarioContext'),
    ])
    app = (
      <SessioneProvider client={clientDemo}>
        <ApiVotiProvider api={apiVotiDemo}>
          <ApiItinerarioProvider api={apiItinerarioDemo}><RouterProvider router={router} /></ApiItinerarioProvider>
        </ApiVotiProvider>
      </SessioneProvider>
    )
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErroreRadice>{app}</ErroreRadice>
    </StrictMode>,
  )
}
void avvia()
