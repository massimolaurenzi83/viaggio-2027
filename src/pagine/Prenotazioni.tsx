import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowLeft, Copy, FileText, Plus, Trash2 } from 'lucide-react'
import { useApiPrenotazioni, usePrenotazioni } from '../lib/ApiPrenotazioniContext'
import { scaricaAllegato, type Prenotazione } from '../lib/prenotazioni'
import { riepilogo } from '../prenotazioni/passi'
import { ICONE } from './NuovaPrenotazione'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'

const SETTIMANA = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
function giornoLungo(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`)
  return `${SETTIMANA[d.getUTCDay()]} ${d.getUTCDate()} ${MESI[d.getUTCMonth()]}`
}
const IN_EVIDENZA = new Set(['partenza', 'arrivo', 'da', 'a', 'ora', 'oraRitiro', 'checkin', 'checkout', 'indirizzo', 'incontro', 'ritiro'])

function Carta({ p, onTogli }: { p: Prenotazione; onTogli(): void }) {
  const api = useApiPrenotazioni()
  const [copiato, setCopiato] = useState(false)
  const [errore, setErrore] = useState<string | null>(null)
  const Icona = ICONE[p.tipo]
  const codice = p.dati.pnr || p.dati.codice
  const righe = riepilogo(p.tipo, p.dati).filter((r) => IN_EVIDENZA.has(r.chiave))
  async function apri() {
    setErrore(null)
    // La finestra si apre subito (i browser bloccano quelle aperte dopo un'attesa), poi riceve il file.
    const finestra = window.open('', '_blank')
    try {
      const url = await scaricaAllegato(api, p.allegato!, import.meta.env.VITE_SUPABASE_URL ?? '')
      if (finestra) finestra.location.href = url
      else window.location.href = url
    } catch {
      finestra?.close()
      setErrore('Allegato non raggiungibile: la prima volta serve la rete, poi resta disponibile anche offline.')
    }
  }
  return (
    <motion.article aria-label={p.titolo} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl bg-superficie p-4 ring-1 ring-white/10">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-fucsia to-arancio text-notte"><Icona size={22} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h3 className="font-titolo text-xl uppercase leading-tight">{p.titolo}</h3>
          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
            {righe.map((r) => <div key={r.chiave} className="contents"><dt className="text-white/50">{r.etichetta}</dt><dd className="truncate">{r.valore}</dd></div>)}
          </dl>
        </div>
        <button type="button" onClick={onTogli} aria-label={`Togli ${p.titolo}`} className="text-white/40"><Trash2 size={16} /></button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {codice && (
          <button type="button" aria-label={`Copia il codice ${codice}`}
            onClick={() => { void navigator.clipboard?.writeText(codice); setCopiato(true); setTimeout(() => setCopiato(false), 1500) }}
            className="inline-flex items-center gap-1.5 rounded-full bg-notte px-3 py-1.5 font-mono text-sm tracking-widest ring-1 ring-white/15">
            <Copy size={14} aria-hidden /> {copiato ? 'Copiato!' : codice}
          </button>
        )}
        {p.allegato && (
          <button type="button" onClick={() => void apri()} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ring-turchese/50 text-turchese">
            <FileText size={14} aria-hidden /> Apri allegato
          </button>
        )}
      </div>
      {errore && <p className="mt-2 text-xs text-fucsia">{errore}</p>}
    </motion.article>
  )
}

/** Tutte le prenotazioni del gruppo, giorno per giorno, con codici da copiare e allegati. */
export default function Prenotazioni() {
  const api = useApiPrenotazioni()
  const { lista, pronto, errore, ricarica } = usePrenotazioni()
  const [problema, setProblema] = useState<string | null>(null)
  const giorni = [...new Set(lista.map((p) => p.data))].sort()

  async function togli(id: string) {
    setProblema(null)
    try { await api.togli(id) } catch { setProblema('Non riesco a togliere la prenotazione: riprova.') }
    await ricarica()
  }

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Prenotazioni</TitoloGradiente>
      <p className="mt-2 text-white/70">Voli, hotel, auto, escursioni e biglietti di tutti. Si annullano dal registro delle modifiche.</p>
      <Link to="/prenotazioni/nuova" className="mt-6 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia to-arancio py-4 font-titolo text-xl uppercase text-notte">
        <Plus size={22} aria-hidden /> Aggiungi
      </Link>
      {(errore || problema) && <p role="alert" className="mt-4 text-sm text-fucsia">{problema ?? 'Non riesco ad aggiornare le prenotazioni: controlla la connessione.'}</p>}
      {!pronto ? (
        <div className="mt-16 grid place-items-center" aria-busy="true"><span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" /></div>
      ) : lista.length === 0 ? (
        <p className="mt-10 text-center text-white/60">Ancora nessuna prenotazione. Quando prenotate qualcosa, aggiungetela qui: la ritrovate in viaggio anche offline.</p>
      ) : (
        giorni.map((g) => (
          <section key={g} aria-label={giornoLungo(g)} className="mt-8">
            <h2 className="font-titolo text-2xl uppercase tracking-wide text-arancio">{giornoLungo(g)}</h2>
            <div className="mt-3 flex flex-col gap-3">
              {lista.filter((p) => p.data === g).map((p) => <Carta key={p.id} p={p} onTogli={() => void togli(p.id)} />)}
            </div>
          </section>
        ))
      )}
    </Pagina>
  )
}
