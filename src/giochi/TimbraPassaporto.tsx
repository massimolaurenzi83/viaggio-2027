import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Stamp } from 'lucide-react'
import { Link } from 'react-router'
import type { Luogo } from '../contenuti/tipi'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { usePartecipanteOpzionale } from '../lib/SessioneContext'
import { distanzaMetri, PUNTI, VICINO_METRI } from './regole'
import Timbro from './Timbro'

function posizione(): Promise<{ lat: number; lng: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((ok) => navigator.geolocation.getCurrentPosition(
    (p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => ok(null), { timeout: 8000, maximumAge: 60000 }))
}

/** "Ci siamo!": timbra il passaporto per questo luogo (con verifica di vicinanza se la posizione è attiva). */
export default function TimbraPassaporto({ luogo }: { luogo: Luogo }) {
  const api = useApiGiochi()
  const { stato, ricarica } = useGiochi()
  const io = usePartecipanteOpzionale()
  const [stampa, setStampa] = useState<'no' | 'attendi' | 'fatto'>('no')
  const [errore, setErrore] = useState(false)
  if (!io) return null
  const mio = stato.timbri.find((t) => t.partecipante === io.id && t.slug === luogo.slug)
  const altri = stato.timbri.filter((t) => t.partecipante !== io.id && t.slug === luogo.slug)
    .map((t) => stato.punteggi.find((p) => p.id === t.partecipante)?.nome).filter(Boolean)

  async function timbra() {
    setStampa('attendi'); setErrore(false)
    try {
      const qui = await posizione()
      const vicino = !!qui && distanzaMetri(qui, luogo.posizione) <= VICINO_METRI
      await api.checkIn(luogo.slug, vicino)
      setStampa('fatto')
      void ricarica()
    } catch {
      setStampa('no'); setErrore(true)
    }
  }

  return (
    <section aria-label="Passaporto" className="mt-8 rounded-3xl bg-superficie p-5 ring-1 ring-white/10">
      <div className="flex items-center gap-4">
        <div className="w-20 shrink-0">
          <Timbro nome={luogo.nome} colore={io.colore} data={mio?.il ?? (stampa === 'fatto' ? new Date().toISOString() : undefined)} nuovo={stampa === 'fatto'} vicino={mio?.vicino} />
        </div>
        <div className="min-w-0 flex-1">
          {mio || stampa === 'fatto' ? (
            <p className="font-bold">Timbrato! <Link to="/passaporto" className="text-turchese underline">Apri il passaporto</Link></p>
          ) : (
            <button type="button" onClick={() => void timbra()} disabled={stampa === 'attendi'}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia to-arancio px-4 py-3 font-extrabold text-notte disabled:opacity-60">
              <Stamp size={18} aria-hidden /> {stampa === 'attendi' ? 'Timbro…' : 'Ci siamo! Timbra il passaporto'}
            </button>
          )}
          {altri.length > 0 && <p className="mt-2 text-xs text-white/60">Già timbrato da {altri.join(', ')}</p>}
          {errore && <p role="alert" className="mt-2 text-xs text-fucsia">Timbro non riuscito: serve la rete. Riprova tra poco.</p>}
        </div>
      </div>
      <AnimatePresence>
        {stampa === 'fatto' && (
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 text-center font-titolo text-2xl text-arancio">
            +{PUNTI.timbro} punti
          </motion.p>
        )}
      </AnimatePresence>
    </section>
  )
}
