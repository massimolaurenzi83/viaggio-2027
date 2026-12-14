import { useEffect, useMemo, useState, useRef } from 'react'
import { useNavigate, useBlocker } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { BedDouble, Car, Check, ChevronLeft, FileText, Paperclip, Plane, Search, Ticket, Palmtree, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { LUOGHI } from '../contenuti/catalogo'
import { useApiPrenotazioni } from '../lib/ApiPrenotazioniContext'
import { useApiItinerario } from '../lib/ApiItinerarioContext'
import { controllaAllegato } from '../lib/prenotazioni'
import { normalizza, PASSI, riepilogo, TIPI, titolo, type Passo, type Tipo } from '../prenotazioni/passi'
import { finestraViaggio } from '../prenotazioni/valida'
import { Ascolta, Microfono } from '../componenti/Voce'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'

export const ICONE: Record<Tipo, LucideIcon> = { volo: Plane, hotel: BedDouble, auto: Car, escursione: Palmtree, biglietto: Ticket }
const ordinati = [...LUOGHI].sort((a, b) => a.nome.localeCompare(b.nome, 'it'))

type Risultato = { display_name: string; lat: string; lon: string }

function CampoIndirizzo({ valore, onScegli }: { valore: string; onScegli(v: string, lat: string, lng: string): void }) {
  const [cerca, setCerca] = useState(valore)
  const [risultati, setRisultati] = useState<Risultato[] | null>(null)
  const [errore, setErrore] = useState(false)
  async function vai() {
    setErrore(false); setRisultati(null)
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=it&q=${encodeURIComponent(cerca)}`)
      setRisultati(await r.json())
    } catch { setErrore(true) }
  }
  return (
    <div>
      <div className="flex gap-2">
        <input aria-label="Indirizzo da cercare" value={cerca} onChange={(e) => setCerca(e.target.value)} placeholder="es. Calle 7, Tulum"
          className="min-w-0 flex-1 rounded-2xl bg-notte px-4 py-3 ring-1 ring-white/15" />
        <button type="button" onClick={() => void vai()} disabled={cerca.trim().length < 3}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 font-bold text-notte disabled:opacity-40"><Search size={16} aria-hidden /> Cerca</button>
      </div>
      {errore && <p className="mt-2 text-sm text-fucsia">Ricerca non riuscita: scrivi l'indirizzo a mano e tocca "Usa questo".</p>}
      {risultati && (
        <ul className="mt-3 flex flex-col gap-2">
          {risultati.length === 0 && <li className="text-sm text-white/60">Nessun risultato: prova con meno parole.</li>}
          {risultati.map((r) => (
            <li key={`${r.lat},${r.lon}`}>
              <button type="button" onClick={() => onScegli(r.display_name, r.lat, r.lon)}
                className={`w-full rounded-2xl p-3 text-left text-sm ring-1 ${valore === r.display_name ? 'bg-turchese/20 ring-turchese' : 'ring-white/15'}`}>{r.display_name}</button>
            </li>
          ))}
        </ul>
      )}
      {cerca.trim() && cerca !== valore && (
        <button type="button" onClick={() => onScegli(cerca.trim(), '', '')} className="mt-2 text-sm text-white/60 underline">Usa questo: "{cerca.trim()}"</button>
      )}
      <p className="mt-3 text-[10px] text-white/40">Ricerca © OpenStreetMap (Nominatim)</p>
    </div>
  )
}

function Campo({ passo, valore, onCambia }: { passo: Passo; valore: string; onCambia(v: string, extra?: Record<string, string>): void }) {
  const base = 'w-full rounded-2xl bg-notte px-4 py-4 text-lg ring-1 ring-white/15 focus:outline-none focus:ring-fucsia'
  if (passo.campo === 'data') return <input type="date" aria-label={passo.domanda} value={valore} onChange={(e) => onCambia(e.target.value)} className={base} />
  if (passo.campo === 'luogo') {
    return (
      <select aria-label={passo.domanda} value={valore} onChange={(e) => onCambia(e.target.value)} className={base}>
        <option value="">{passo.facoltativo ? 'Nessuno' : 'Scegli…'}</option>
        {ordinati.map((l) => <option key={l.slug} value={l.slug}>{l.nome} ({l.paese === 'ny' ? 'NY' : 'MX'})</option>)}
      </select>
    )
  }
  if (passo.campo === 'indirizzo') return <CampoIndirizzo valore={valore} onScegli={(v, lat, lng) => onCambia(v, { lat, lng })} />
  return (
    <div className="flex gap-2">
      <input aria-label={passo.domanda} value={valore} placeholder={passo.esempio} onChange={(e) => onCambia(e.target.value)}
        inputMode={passo.campo === 'ora' ? 'numeric' : 'text'}
        autoCapitalize={passo.campo === 'codice' || passo.campo === 'aeroporto' ? 'characters' : 'sentences'}
        className={`${base} ${passo.campo === 'codice' || passo.campo === 'aeroporto' ? 'font-mono uppercase tracking-widest' : ''}`} />
      <Microfono onTesto={(t) => onCambia(passo.campo === 'codice' || passo.campo === 'aeroporto' ? t.replace(/\s+/g, '') : t)} />
    </div>
  )
}

/** Procedura guidata: tipo → allegato → una domanda per schermata → riepilogo → salva. */
export default function NuovaPrenotazione() {
  const api = useApiPrenotazioni()
  const apiIt = useApiItinerario()
  const vai = useNavigate()
  const [tipo, setTipo] = useState<Tipo | null>(null)
  const [indice, setIndice] = useState(-1) // -1 = allegato
  const [risposte, setRisposte] = useState<Record<string, string>>({})
  const [extra, setExtra] = useState<Record<string, string>>({})
  const [toccati, setToccati] = useState<Set<string>>(new Set())
  const [riep, setRiep] = useState(false)
  const [tornaAlRiep, setTornaAlRiep] = useState(false)
  const [allegato, setAllegato] = useState<File | null>(null)
  const [anteprima, setAnteprima] = useState<string | null>(null)
  const [problema, setProblema] = useState<string | null>(null)
  const [esci, setEsci] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const [dataInizio, setDataInizio] = useState('2027-08-15')

  useEffect(() => { apiIt.impostazioni().then((i) => setDataInizio(i.dataInizio), () => {}) }, [apiIt])
  useEffect(() => {
    if (!allegato || !allegato.type.startsWith('image/')) { setAnteprima(null); return }
    const u = URL.createObjectURL(allegato)
    setAnteprima(u)
    return () => URL.revokeObjectURL(u)
  }, [allegato])

  const f = useMemo(() => finestraViaggio(dataInizio), [dataInizio])
  const passi = tipo ? PASSI[tipo] : []
  const passo = indice >= 0 ? passi[indice] : undefined
  const esito = passo ? passo.controlla(risposte[passo.chiave] ?? '', risposte, f) : undefined
  const tutto = tipo ? normalizza(tipo, risposte, f) : null
  const ciSonoDati = Object.values(risposte).some(Boolean) || !!allegato
  // Indietro di sistema (Android, gesto iPhone) con risposte date: si chiede prima di perderle.
  const uscitaVoluta = useRef(false)
  const blocco = useBlocker(({ currentLocation, nextLocation }) =>
    ciSonoDati && !salvo && !uscitaVoluta.current && currentLocation.pathname !== nextLocation.pathname)
  const chiedeUscita = esci || blocco.state === 'blocked'
  function esciDavvero() {
    if (blocco.state === 'blocked') { blocco.proceed(); return }
    uscitaVoluta.current = true
    vai('/prenotazioni')
  }
  function resta() {
    setEsci(false)
    if (blocco.state === 'blocked') blocco.reset()
  }
  const ultimoTipo = useRef<string | null>(null)

  function avanti() {
    if (!passo || !esito || esito.errore) return
    setRisposte((r) => ({ ...r, [passo.chiave]: esito.valore }))
    if (tornaAlRiep || indice === passi.length - 1) { setRiep(true); setTornaAlRiep(false) } else setIndice(indice + 1)
  }
  function indietro() {
    if (riep) { setRiep(false); setIndice(passi.length - 1) } else if (indice >= 0) setIndice(indice - 1)
    else setTipo(null)
  }
  function scegliFile(file: File | undefined) {
    if (!file) return
    const p = controllaAllegato(file)
    setProblema(p)
    if (!p) setAllegato(file)
  }
  async function salva() {
    if (!tipo || !tutto || Object.keys(tutto.errori).length) return
    setSalvo(true); setProblema(null)
    try {
      const percorso = allegato ? await api.caricaAllegato(allegato) : undefined
      const dati = { ...tutto.dati, ...extra }
      await api.salva({
        tipo, titolo: titolo(tipo, dati), dati, data: dati.data || dati.checkin || dati.dataRitiro,
        fuso: tutto.fuso, slug: dati.luogo || undefined, allegato: percorso,
      })
      vai('/prenotazioni')
    } catch {
      setProblema('Non riesco a salvare: controlla la connessione e riprova. I dati restano qui.')
      setSalvo(false)
    }
  }

  return (
    <Pagina>
      <div className="flex items-center justify-between">
        <button type="button" onClick={indietro} disabled={!tipo} className="inline-flex items-center gap-1 text-sm text-white/60 disabled:invisible"><ChevronLeft size={16} aria-hidden /> Indietro</button>
        <button type="button" aria-label="Esci" onClick={() => (ciSonoDati ? setEsci(true) : vai('/prenotazioni'))}
          className="grid size-9 place-items-center rounded-full ring-1 ring-white/20"><X size={18} /></button>
      </div>
      <AnimatePresence>
        {chiedeUscita && (
          <motion.div role="alertdialog" aria-label="Uscire?" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-3 rounded-2xl bg-superficie p-4 ring-1 ring-fucsia/40">
            <p className="text-sm">Esci senza salvare? Le risposte date finora si perdono.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={esciDavvero} className="flex-1 rounded-full bg-white py-2 text-center font-bold text-notte">Esci</button>
              <button type="button" onClick={resta} className="flex-1 rounded-full py-2 font-bold ring-1 ring-white/20">Resto</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {tipo && (anteprima || allegato) && (
        <div className="sticky top-2 z-10 mt-3 flex items-center gap-3 rounded-2xl bg-superficie/95 p-2 ring-1 ring-white/10 backdrop-blur">
          {anteprima ? <a href={anteprima} target="_blank" rel="noreferrer"><img src={anteprima} alt="Allegato" className="h-16 w-12 rounded-lg object-cover" /></a>
            : <FileText size={28} className="m-2 text-turchese" aria-hidden />}
          <span className="min-w-0 flex-1 truncate text-xs text-white/70">{allegato?.name}</span>
        </div>
      )}

      {!tipo ? (
        <>
          <TitoloGradiente className="mt-6 text-5xl">Nuova prenotazione</TitoloGradiente>
          <p className="mt-2 text-white/70">Che cosa avete prenotato?</p>
          <ul className="mt-6 grid grid-cols-2 gap-3">
            {TIPI.map((t, i) => {
              const Icona = ICONE[t.tipo]
              return (
                <motion.li key={t.tipo} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                  className={t.tipo === 'biglietto' ? 'col-span-2' : ''}>
                  <button type="button" onClick={() => { if (ultimoTipo.current !== t.tipo) setRisposte({}); ultimoTipo.current = t.tipo; setTipo(t.tipo); setIndice(-1); setRiep(false) }}
                    className="flex h-full w-full flex-col items-start gap-2 rounded-3xl bg-superficie p-4 text-left ring-1 ring-white/10">
                    <Icona size={30} className="text-arancio" aria-hidden />
                    <span className="font-titolo text-2xl uppercase">{t.nome}</span>
                    <span className="text-xs text-white/60">{t.descrizione}</span>
                  </button>
                </motion.li>
              )
            })}
          </ul>
        </>
      ) : riep && tutto ? (
        <section aria-label="Riepilogo" className="mt-6">
          <TitoloGradiente livello={2} className="text-4xl">Tutto giusto?</TitoloGradiente>
          <dl className="mt-5 divide-y divide-white/10 rounded-3xl bg-superficie ring-1 ring-white/10">
            {riepilogo(tipo, tutto.dati).map((r) => (
              <div key={r.chiave} className="flex items-center gap-3 px-4 py-3">
                <dt className="w-28 shrink-0 text-xs uppercase tracking-wider text-white/50">{r.etichetta}</dt>
                <dd className="min-w-0 flex-1 break-words font-semibold">{r.valore}
                  {tutto.errori[r.chiave] && <span data-errore className="block text-xs font-normal text-fucsia">{tutto.errori[r.chiave]}</span>}
                  {tutto.avvisi[r.chiave] && <span className="block text-xs font-normal text-arancio">{tutto.avvisi[r.chiave]}</span>}
                </dd>
                <button type="button" aria-label={`Modifica ${r.etichetta}`} className="text-xs text-turchese"
                  onClick={() => { setIndice(passi.findIndex((p) => p.chiave === r.chiave)); setRiep(false); setTornaAlRiep(true) }}>Modifica</button>
              </div>
            ))}
          </dl>
          {Object.keys(tutto.errori).length > 0 && <p role="alert" className="mt-4 text-sm text-fucsia">Correggi le voci in rosso (tocca «Modifica») per poter salvare.</p>}
          {problema && <p role="alert" className="mt-4 text-sm text-fucsia">{problema}</p>}
          <button type="button" onClick={() => void salva()} disabled={salvo || Object.keys(tutto.errori).length > 0}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia to-arancio py-4 font-titolo text-xl uppercase text-notte disabled:opacity-50">
            <Check size={22} aria-hidden /> {salvo ? 'Salvo…' : 'Salva'}
          </button>
        </section>
      ) : indice === -1 ? (
        <section aria-label="Allegato" className="mt-6">
          <p className="text-xs font-bold uppercase tracking-widest text-arancio">{TIPI.find((t) => t.tipo === tipo)?.nome}</p>
          <TitoloGradiente livello={2} className="mt-2 text-4xl">Hai la conferma?</TitoloGradiente>
          <p className="mt-3 text-white/75">Allega il PDF o uno screenshot della mail: resta in alto mentre rispondi, così copi i dati senza cambiare app. Si apre anche offline in viaggio.</p>
          <label className="mt-6 flex cursor-pointer items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-white/20 p-6 font-bold">
            <Paperclip size={20} aria-hidden /> {allegato ? 'Cambia allegato' : 'Scegli il file'}
            <input type="file" accept="application/pdf,image/*" className="sr-only" aria-label="Allegato" onChange={(e) => scegliFile(e.target.files?.[0])} />
          </label>
          {problema && <p role="alert" className="mt-3 text-sm text-fucsia">{problema}</p>}
          <button type="button" onClick={() => setIndice(0)} className="mt-6 w-full rounded-full bg-white py-4 font-bold text-notte">
            {allegato ? 'Avanti' : 'Avanti senza allegato'}
          </button>
        </section>
      ) : passo && esito ? (
        <AnimatePresence mode="wait">
          <motion.section key={passo.chiave} aria-label={passo.domanda} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="mt-6">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-fucsia to-arancio transition-all" style={{ width: `${((indice + 1) / passi.length) * 100}%` }} />
            </div>
            <p className="mt-3 text-xs text-white/50">Domanda {indice + 1} di {passi.length}{passo.facoltativo && ' · facoltativa'}</p>
            <h1 className="mt-2 font-titolo text-4xl uppercase leading-tight">{passo.domanda}</h1>
            <p className="mt-3 text-white/75">{passo.spiegazione}</p>
            <div className="mt-3"><Ascolta testo={`${passo.domanda}. ${passo.spiegazione}`} /></div>
            <div className="mt-5">
              <Campo passo={passo} valore={risposte[passo.chiave] ?? ''} onCambia={(v, x) => {
                setRisposte((r) => ({ ...r, [passo.chiave]: v }))
                setToccati((t) => new Set(t).add(passo.chiave))
                if (x) setExtra((e) => ({ ...e, ...x }))
              }} />
            </div>
            {esito.errore && toccati.has(passo.chiave) && <p className="mt-3 text-sm text-fucsia">{esito.errore}</p>}
            {esito.avviso && <p className="mt-3 text-sm text-arancio">{esito.avviso}</p>}
            <button type="button" onClick={avanti} disabled={!!esito.errore}
              className="mt-8 w-full rounded-full bg-white py-4 font-bold text-notte disabled:opacity-40">
              {tornaAlRiep ? 'Torna al riepilogo' : indice === passi.length - 1 ? 'Vedi il riepilogo' : 'Avanti'}
            </button>
          </motion.section>
        </AnimatePresence>
      ) : null}
    </Pagina>
  )
}
