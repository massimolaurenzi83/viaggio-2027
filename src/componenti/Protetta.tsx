import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useSessione } from '../lib/SessioneContext'
import type { Partecipante } from '../lib/sessione'
import AvvisoServer from './AvvisoServer'
import Pagina from './Pagina'

/** Mostra il contenuto solo a un dispositivo collegato a un partecipante. */
export default function Protetta({ children }: { children: (p: Partecipante) => ReactNode }) {
  const { stato, partecipante, riprova } = useSessione()
  if (stato === 'ospite') return <Navigate to="/accedi" replace />
  if (stato === 'errore') return <Pagina><AvvisoServer onRiprova={riprova} /></Pagina>
  if (stato === 'pronto' && partecipante) return <>{children(partecipante)}</>
  return (
    <div className="grid min-h-dvh place-items-center bg-notte" aria-busy="true">
      <span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" />
    </div>
  )
}
