import { useEffect, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useSessione } from '../lib/SessioneContext'
import { rinnovaIscrizione } from '../push/push'
import { trailerGiaVisto } from '../lib/trailer'
import type { Partecipante } from '../lib/sessione'
import AvvisoRete from './AvvisoRete'
import AvvisoServer from './AvvisoServer'
import Pagina from './Pagina'

/**
 * Mostra il contenuto solo a un dispositivo collegato a un partecipante.
 * A ogni apertura porta al trailer (salvo "Non mostrarlo più"), poi a "Chi sei" se manca il simbolo (pagine che usano `primaApertura` per non rimandare a sé stesse).
 */
let rinnovata = false

export default function Protetta({ children, primaApertura = false }: { children: (p: Partecipante) => ReactNode; primaApertura?: boolean }) {
  const { stato, partecipante, riprova, offline } = useSessione()
  const pref = partecipante?.preferenze
  const vuole = !!(pref && (pref.notifiche || pref.parole || pref.promemoria))
  // Una volta per apertura dell'app: rinnova l'iscrizione alle notifiche (se era fallita o il telefono l'ha cambiata).
  useEffect(() => {
    if (stato !== 'pronto' || !vuole || rinnovata) return
    rinnovata = true
    void rinnovaIscrizione(true)
  }, [stato, vuole])
  if (stato === 'ospite') return <Navigate to="/accedi" replace />
  if (stato === 'errore') return <Pagina><AvvisoServer onRiprova={riprova} /></Pagina>
  if (stato === 'pronto' && partecipante) {
    // Il trailer parte a ogni apertura dell'app, finché non si spunta "Non mostrarlo più" (trailerVisto).
    if (!primaApertura && !partecipante.trailerVisto && !trailerGiaVisto()) return <Navigate to="/trailer" replace />
    if (!primaApertura && !partecipante.avatar) return <Navigate to="/chi-sei" replace />
    return (
      <>
        <AvvisoRete />
        {offline && (
          <p role="status" className="sticky top-0 z-40 bg-arancio px-4 py-1.5 text-center text-xs font-bold text-notte">
            Senza rete: stai vedendo l'ultima copia salvata sul telefono
          </p>
        )}
        {children(partecipante)}
      </>
    )
  }
  return (
    <div className="grid min-h-dvh place-items-center bg-notte" aria-busy="true">
      <span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" />
    </div>
  )
}
