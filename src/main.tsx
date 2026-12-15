import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from './router'
import { SessioneProvider } from './lib/SessioneContext'
import ErroreRadice from './componenti/ErroreRadice'
import { AudioProvider } from './audio/AudioContext'
import { MiniLettore } from './audio/Lettore'
import { attivaAggiornamenti } from './lib/aggiornamenti'
import './stile.css'

async function avvia() {
  let app: ReactNode = <SessioneProvider><RouterProvider router={router} /></SessioneProvider>
  // Modalità dimostrativa: solo in sviluppo con VITE_DEMO=1; nella build pubblicata questo ramo non esiste.
  if (import.meta.env.DEV && import.meta.env.VITE_DEMO === '1') {
    const [{ clientDemo, apiVotiDemo, apiItinerarioDemo, apiPrenotazioniDemo, apiGiochiDemo, apiAlbumDemo }, { ApiVotiProvider }, { ApiItinerarioProvider }, { ApiPrenotazioniProvider }, { ApiGiochiProvider }, { ApiAlbumProvider }] = await Promise.all([
      import('./demo/demo'), import('./lib/ApiVotiContext'), import('./lib/ApiItinerarioContext'), import('./lib/ApiPrenotazioniContext'), import('./lib/ApiGiochiContext'), import('./lib/ApiAlbumContext'),
    ])
    app = (
      <SessioneProvider client={clientDemo}>
        <ApiVotiProvider api={apiVotiDemo}>
          <ApiItinerarioProvider api={apiItinerarioDemo}>
            <ApiPrenotazioniProvider api={apiPrenotazioniDemo}><ApiGiochiProvider api={apiGiochiDemo}><ApiAlbumProvider api={apiAlbumDemo}><RouterProvider router={router} /></ApiAlbumProvider></ApiGiochiProvider></ApiPrenotazioniProvider>
          </ApiItinerarioProvider>
        </ApiVotiProvider>
      </SessioneProvider>
    )
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErroreRadice><AudioProvider>{app}<MiniLettore /></AudioProvider></ErroreRadice>
    </StrictMode>,
  )
}
void avvia()
attivaAggiornamenti({ sw: navigator.serviceWorker, doc: document, ricarica: () => location.reload(), adesso: () => performance.now() })
