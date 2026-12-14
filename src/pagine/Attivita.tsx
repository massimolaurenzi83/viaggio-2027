import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowLeft, Undo2 } from 'lucide-react'
import { useApiItinerario } from '../lib/ApiItinerarioContext'
import { useItinerario } from '../lib/useItinerario'
import { useVoti } from '../lib/useVoti'
import { ErroreNonAnnullabile, tempoFa } from '../lib/itinerario'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Avatar from '../componenti/Avatar'

/** Registro delle modifiche all'itinerario: chi, cosa, quando, e "Annulla". */
export default function Attivita() {
  const api = useApiItinerario()
  const { pronto, errore, attivita, ricarica } = useItinerario()
  const { avanzamento } = useVoti()
  const [messaggio, setMessaggio] = useState<string | null>(null)
  const persone = new Map(avanzamento.map((a) => [a.id, a]))

  async function annulla(id: number) {
    setMessaggio(null)
    try {
      await api.annulla(id)
    } catch (e) {
      setMessaggio(e instanceof ErroreNonAnnullabile
        ? 'Questa modifica non si può più annullare: nel frattempo qualcuno ha cambiato di nuovo quella tappa.'
        : 'Annullamento non riuscito: controlla la connessione e riprova.')
    }
    await ricarica()
  }

  return (
    <Pagina>
      <Link to="/itinerario/ny" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Itinerario</Link>
      <TitoloGradiente className="mt-4 text-6xl">Modifiche</TitoloGradiente>
      <p className="mt-2 text-white/70">Chi ha cambiato cosa. Ogni modifica si può annullare.</p>
      {errore && <p role="alert" className="mt-4 text-sm text-fucsia">Non riesco ad aggiornare il registro: controlla la connessione.</p>}
      {messaggio && <p role="alert" className="mt-4 rounded-2xl bg-fucsia/15 p-3 text-sm text-fucsia">{messaggio}</p>}

      {!pronto ? (
        <div className="mt-16 grid place-items-center" aria-busy="true"><span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" /></div>
      ) : attivita.length === 0 ? (
        <p className="mt-10 text-center text-white/60">Ancora nessuna modifica.</p>
      ) : (
        <ol className="mt-6 flex flex-col gap-2">
          {attivita.map((a, i) => {
            const p = a.chi ? persone.get(a.chi) : undefined
            const annullabile = !a.annullata && a.tipo !== 'annulla'
            return (
              <motion.li key={a.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}
                className={`flex items-center gap-3 rounded-2xl bg-superficie p-3 ring-1 ring-white/10 ${a.annullata ? 'opacity-50' : ''}`}>
                <Avatar avatar={p?.avatar ?? null} colore={p?.colore ?? '#888888'} nome={p?.nome ?? '?'} dimensione={34} />
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm ${a.annullata ? 'line-through' : ''}`}>{a.testo}</span>
                  <span className="text-xs text-white/50">{tempoFa(a.quando)}{a.annullata && ' · annullata'}</span>
                </span>
                {annullabile && (
                  <button type="button" onClick={() => void annulla(a.id)} aria-label={`Annulla: ${a.testo}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
                    <Undo2 size={14} aria-hidden /> Annulla
                  </button>
                )}
              </motion.li>
            )
          })}
        </ol>
      )}
    </Pagina>
  )
}
