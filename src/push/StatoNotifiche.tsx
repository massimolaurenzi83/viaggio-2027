import { useEffect, useState } from 'react'
import { BellRing, RefreshCw, TriangleAlert } from 'lucide-react'
import { chiediPermesso, iscrivi, statoNotifiche, type StatoNotifiche as Stato } from './push'

const iPhone = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)

/** Riga sotto le preferenze: dice se le notifiche funzionano su questo telefono e, se no, cosa fare. */
export default function StatoNotifiche() {
  const [stato, setStato] = useState<Stato | null>(null)
  const [lavoro, setLavoro] = useState(false)
  const [errore, setErrore] = useState(false)

  useEffect(() => {
    let vivo = true
    void statoNotifiche().then((s) => { if (vivo) setStato(s) })
    return () => { vivo = false }
  }, [])

  async function riprova() {
    setLavoro(true); setErrore(false)
    // Il permesso va chiesto subito, dentro il tocco.
    const permesso = chiediPermesso()
    try {
      if ((await permesso) === 'granted') await iscrivi()
      setStato(await statoNotifiche())
    } catch {
      setErrore(true)
    } finally { setLavoro(false) }
  }

  if (!stato) return null
  if (stato === 'attive') {
    return <p className="mt-3 flex items-center gap-2 text-sm text-turchese"><BellRing size={16} aria-hidden /> Notifiche attive su questo telefono</p>
  }

  return (
    <div className="mt-3 rounded-2xl border border-arancio/50 bg-arancio/10 p-4 text-sm">
      <p className="flex items-start gap-2 font-semibold text-arancio">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
        {stato === 'non-supportate' && 'Questo browser non supporta le notifiche.'}
        {stato === 'negate' && 'Permesso negato: le notifiche sono bloccate su questo telefono.'}
        {(stato === 'da-attivare' || stato === 'non-iscritto') && 'Le notifiche non sono ancora attive su questo telefono.'}
      </p>
      {stato === 'non-supportate' && (
        <p className="mt-2 text-white/80">
          {iPhone()
            ? 'Su iPhone funzionano solo con l\'app installata: apri il link in Safari, Condividi → "Aggiungi alla schermata Home" e apri l\'app dall\'icona.'
            : 'Apri il tuo link in Chrome (se sei dentro WhatsApp: tre puntini → "Apri in Chrome") e torna qui.'}
        </p>
      )}
      {stato === 'negate' && (
        <p className="mt-2 text-white/80">
          {iPhone()
            ? 'Impostazioni del telefono → Notifiche → l\'app del viaggio → Consenti notifiche.'
            : 'Tocca il lucchetto accanto all\'indirizzo → Autorizzazioni → Notifiche → Consenti. Con l\'app installata: tieni premuta l\'icona → Informazioni app → Notifiche.'}
          {' '}Poi torna qui e premi Riprova.
        </p>
      )}
      {stato !== 'non-supportate' && (
        <button type="button" onClick={() => void riprova()} disabled={lavoro}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-bold text-notte disabled:opacity-50">
          <RefreshCw size={14} aria-hidden /> Riprova ad attivarle
        </button>
      )}
      {errore && <p role="alert" className="mt-2 text-fucsia">Non sono riuscito ad attivarle: controlla la connessione e riprova.</p>}
    </div>
  )
}
