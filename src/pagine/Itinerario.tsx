import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, ArrowLeft, BedDouble, History, Lock, Plane, Sparkles, Wand2 } from 'lucide-react'
import { luoghiDi, luogoPerSlug } from '../contenuti/catalogo'
import type { Luogo, Paese } from '../contenuti/tipi'
import { useApiVoti } from '../lib/ApiVotiContext'
import { useApiItinerario } from '../lib/ApiItinerarioContext'
import { useItinerario } from '../lib/useItinerario'
import { useVoti } from '../lib/useVoti'
import { useSessione } from '../lib/SessioneContext'
import { dataDelGiorno, etichettaData, GIORNI, votiCambiati, type Impostazioni } from '../lib/itinerario'
import { basiDelMessico, centroDi, genera, type Esito, type Ritmo } from '../itinerario/genera'
import type { RigaClassifica } from '../lib/voti'
import { usePrenotazioni } from '../lib/ApiPrenotazioniContext'
import { effetti } from '../prenotazioni/effetti'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'
import CopertinaGiorno from '../componenti/CopertinaGiorno'
import AvvisoAttivita from '../componenti/AvvisoAttivita'
import ScaricaAudioguide from '../audio/ScaricaAudioguide'

const NOMI: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }
const RITMI: { valore: Ritmo; testo: string; spiega: string }[] = [
  { valore: 'rilassato', testo: 'Rilassato', spiega: '2 tappe al giorno' },
  { valore: 'medio', testo: 'Medio', spiega: '3 tappe al giorno' },
  { valore: 'intenso', testo: 'Intenso', spiega: '4 tappe al giorno' },
]

function PannelloViaggio({ imp, onCambia }: { imp: Impostazioni; onCambia(dataInizio: string, ritmo: Ritmo, ordine: Impostazioni['ordine']): void }) {
  return (
    <section aria-label="Impostazioni del viaggio" className="mt-6 flex flex-col gap-4 rounded-3xl bg-superficie p-4 ring-1 ring-white/10">
      <label className="flex items-center justify-between gap-3 text-sm">
        <span className="text-white/70">Partenza</span>
        <select value={imp.dataInizio} onChange={(e) => onCambia(e.target.value, imp.ritmo, imp.ordine)}
          className="rounded-full bg-notte px-4 py-2 font-bold ring-1 ring-white/15">
          <option value="2027-08-15">domenica 15 agosto 2027</option>
          <option value="2027-08-16">lunedì 16 agosto 2027</option>
        </select>
      </label>
      <label className="flex items-center justify-between gap-3 text-sm">
        <span className="text-white/70">Si parte da</span>
        <select value={imp.ordine} onChange={(e) => onCambia(imp.dataInizio, imp.ritmo, e.target.value as Impostazioni['ordine'])}
          className="rounded-full bg-notte px-4 py-2 font-bold ring-1 ring-white/15">
          <option value="ny-mx">New York, poi Messico</option>
          <option value="mx-ny">Messico, poi New York</option>
        </select>
      </label>
      <fieldset>
        <legend className="text-sm text-white/70">Ritmo</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {RITMI.map((r) => (
            <label key={r.valore} className={`cursor-pointer rounded-2xl p-3 text-center ring-1 transition ${imp.ritmo === r.valore ? 'bg-white text-notte ring-white' : 'ring-white/15'}`}>
              <input type="radio" name="ritmo" value={r.valore} checked={imp.ritmo === r.valore} onChange={() => onCambia(imp.dataInizio, r.valore, imp.ordine)} className="sr-only" />
              <span className="block font-bold">{r.testo}</span>
              <span className={`block text-[11px] ${imp.ritmo === r.valore ? 'text-notte/70' : 'text-white/55'}`}>{r.spiega}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  )
}

/** Itinerario di un paese: impostazioni, "Genera", copertine dei giorni, basi per dormire e avvisi. */
export default function Itinerario() {
  const paese: Paese = useParams().paese === 'mx' ? 'mx' : 'ny'
  const apiVoti = useApiVoti()
  const api = useApiItinerario()
  const { partecipante } = useSessione()
  const { stato } = useVoti()
  const { pronto, errore, impostazioni, voci, novita, ricarica } = useItinerario()
  const { lista: prenotazioni } = usePrenotazioni()
  const [classifica, setClassifica] = useState<RigaClassifica[] | null>(null)
  const [esito, setEsito] = useState<Esito | null>(null)
  const [conferma, setConferma] = useState(false)
  const [lavoro, setLavoro] = useState(false)
  const [problema, setProblema] = useState<string | null>(null)

  useEffect(() => {
    setClassifica(null); setEsito(null); setProblema(null)
    apiVoti.classifica(paese).then(setClassifica, () => { setClassifica([]); setProblema('Non riesco a leggere i voti: controlla la connessione e riapri la pagina.') })
  }, [apiVoti, paese])

  const mie = useMemo(() => voci.filter((v) => v.paese === paese), [voci, paese])
  const slugsAudio = useMemo(() => mie.map((v) => v.slug), [mie])
  const giorni = useMemo(() => Array.from({ length: GIORNI[paese] }, (_, i) => {
    const n = i + 1
    const luoghi = mie.filter((v) => v.giorno === n)
      .sort((a, b) => ['mattina', 'pomeriggio', 'sera'].indexOf(a.momento) - ['mattina', 'pomeriggio', 'sera'].indexOf(b.momento) || a.ordine - b.ordine)
      .flatMap((v) => luogoPerSlug(v.slug) ?? [])
    return { n, luoghi }
  }), [mie, paese])
  const basi = paese === 'mx'
    ? basiDelMessico(giorni.map((g) => centroDi(g.luoghi.filter((l) => l.categoria === 'luogo').map((l) => l.posizione))))
    : []
  const eff = impostazioni ? effetti(prenotazioni, impostazioni) : null
  const baseDel = (n: number) => eff?.basiDaHotel.get(`${paese}-${n}`) ?? basi.find((b) => b.giorni.includes(n))?.nome

  const visibile = stato ? !stato.votoSegreto || stato.sbloccata[paese] : false
  const conVoti = (classifica ?? []).some((r) => r.punteggio > 0 || r.jolly.length > 0)
  const cambiati = mie.length > 0 && classifica !== null && votiCambiati(impostazioni?.generato[paese]?.voti, classifica)

  async function generaOra() {
    if (!impostazioni || !classifica) return
    setConferma(false); setLavoro(true); setProblema(null)
    const nuovo = genera({ paese, giorni: GIORNI[paese], ritmo: impostazioni.ritmo, classifica, luoghi: luoghiDi(paese) as Luogo[] })
    try {
      const punteggi = Object.fromEntries(classifica.filter((r) => r.punteggio > 0).map((r) => [r.slug, r.punteggio]))
      await api.salva(paese, nuovo.tappe, punteggi)
      setEsito(nuovo)
      await ricarica()
    } catch {
      setProblema('Non riesco a salvare l\'itinerario: controlla la connessione e riprova.')
    } finally {
      setLavoro(false)
    }
  }

  async function cambiaImpostazioni(d: string, r: Ritmo, o: Impostazioni['ordine']) {
    try { await api.impostaViaggio(d, r, o); await ricarica() } catch { setProblema('Non riesco a salvare le impostazioni.') }
  }

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Itinerario</TitoloGradiente>
      <div className="mt-5 flex items-center justify-between">
        <nav className="inline-flex rounded-full bg-superficie p-1 ring-1 ring-white/10" aria-label="Paese">
          {(['ny', 'mx'] as const).map((p) => (
            <Link key={p} to={`/itinerario/${p}`} aria-current={p === paese ? 'page' : undefined}
              className={`rounded-full px-5 py-2 text-sm font-bold transition ${p === paese ? 'bg-white text-notte' : 'text-white/70'}`}>{NOMI[p]}</Link>
          ))}
        </nav>
        <Link to="/attivita" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-white/70 ring-1 ring-white/15">
          <History size={16} aria-hidden /> Modifiche
        </Link>
      </div>

      {errore && <p role="alert" className="mt-6 text-sm text-fucsia">Non riesco ad aggiornare l'itinerario: controlla la connessione.</p>}
      {problema && <p role="alert" className="mt-6 text-sm text-fucsia">{problema}</p>}

      {!pronto || !impostazioni || classifica === null || !stato ? (
        <div className="mt-16 grid place-items-center" aria-busy="true"><span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" /></div>
      ) : (
        <>
          {eff?.dateSuggerite && (
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-turchese/15 p-4 text-sm ring-1 ring-turchese/40">
              <Plane size={20} className="shrink-0 text-turchese" aria-hidden />
              <p className="flex-1">Il volo dice: partenza il {eff.dateSuggerite.dataInizio.split('-').reverse().join('/')}, prima {eff.dateSuggerite.ordine === 'ny-mx' ? 'New York' : 'il Messico'}.</p>
              <button type="button" onClick={() => void cambiaImpostazioni(eff.dateSuggerite!.dataInizio, impostazioni.ritmo, eff.dateSuggerite!.ordine)}
                className="shrink-0 rounded-full bg-turchese px-3 py-1.5 font-bold text-notte">Usa queste date</button>
            </div>
          )}
          <PannelloViaggio imp={impostazioni} onCambia={cambiaImpostazioni} />

          {!visibile ? (
            <div className="mt-6 rounded-3xl bg-superficie p-5 text-center ring-1 ring-white/10">
              <Lock size={32} className="mx-auto text-arancio" aria-hidden />
              <p className="mt-2 text-white/80">Il voto è segreto: l'itinerario si genera quando hanno votato tutti.</p>
            </div>
          ) : !conVoti ? (
            <div className="mt-6 rounded-3xl bg-superficie p-5 text-center ring-1 ring-white/10">
              <p className="text-white/80">Servono i voti per generare l'itinerario di {NOMI[paese]}.</p>
              <Link to={`/vota/${paese}`} className="mt-4 inline-flex rounded-full bg-white px-6 py-3 font-bold text-notte">Vai a votare</Link>
            </div>
          ) : (
            <div className="mt-6">
              {cambiati && (
                <p className="mb-3 flex items-start gap-2 rounded-2xl bg-arancio/15 p-3 text-sm text-arancio ring-1 ring-arancio/30">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
                  I voti sono cambiati da quando è stato generato. Puoi rigenerarlo (le modifiche a mano si perdono, ma si può annullare).
                </p>
              )}
              <button type="button" disabled={lavoro} onClick={() => (mie.length ? setConferma(true) : void generaOra())}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia to-arancio px-6 py-4 font-titolo text-xl uppercase tracking-wide text-notte shadow-[0_0_40px_-8px] shadow-fucsia disabled:opacity-60">
                <Wand2 size={22} aria-hidden /> {lavoro ? 'Sto creando…' : mie.length ? 'Rigenera' : 'Genera l\'itinerario'}
              </button>
              <AnimatePresence>
                {conferma && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    role="alertdialog" aria-label="Conferma rigenerazione" className="mt-3 overflow-hidden rounded-2xl bg-superficie p-4 ring-1 ring-white/15">
                    <p className="text-sm text-white/80">Rigenero l'itinerario di {NOMI[paese]}? Le modifiche fatte a mano si perdono (puoi sempre annullare dal registro).</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => void generaOra()} className="flex-1 rounded-full bg-white py-2.5 font-bold text-notte">Sì, rigenera</button>
                      <button type="button" onClick={() => setConferma(false)} className="flex-1 rounded-full py-2.5 font-bold ring-1 ring-white/20">No</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {mie.length > 0 && <ScaricaAudioguide slugs={slugsAudio} />}

          {esito && (esito.esclusi.length > 0 || esito.avvisi.length > 0) && (
            <details className="mt-4 rounded-2xl bg-superficie p-4 text-sm ring-1 ring-white/10">
              <summary className="cursor-pointer font-bold">{esito.esclusi.length} luoghi rimasti fuori: perché</summary>
              {esito.avvisi.map((a) => <p key={a} className="mt-2 text-arancio">{a}</p>)}
              <ul className="mt-2 flex flex-col gap-1 text-white/70">
                {esito.esclusi.map((e) => <li key={e.slug}><b className="text-white">{luogoPerSlug(e.slug)?.nome ?? e.slug}</b>: {e.perche}</li>)}
              </ul>
            </details>
          )}

          {basi.length > 0 && (
            <section aria-label="Dove dormire" className="mt-8">
              <h2 className="flex items-center gap-2 font-titolo text-2xl uppercase text-turchese"><BedDouble size={22} aria-hidden /> Dove dormire</h2>
              <ol className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {basi.map((b) => (
                  <li key={`${b.nome}-${b.giorni[0]}`} className="shrink-0 rounded-2xl bg-superficie px-4 py-2 ring-1 ring-turchese/30">
                    <span className="block font-bold">{b.nome}</span>
                    <span className="text-xs text-white/60">{b.giorni.length === 1 ? `giorno ${b.giorni[0]}` : `giorni ${b.giorni[0]}–${b.giorni.at(-1)}`}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {mie.length > 0 ? (
            <section aria-label="Giorni" className="mt-8">
              <h2 className="flex items-center gap-2 font-titolo text-2xl uppercase text-arancio"><Sparkles size={20} aria-hidden /> {GIORNI[paese]} giorni a {NOMI[paese]}</h2>
              <ol className="-mx-6 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4">
                {giorni.map((g, i) => (
                  <CopertinaGiorno key={g.n} indice={i} a={`/giorno/${paese}/${g.n}`} giorno={g.n}
                    data={etichettaData(dataDelGiorno(impostazioni, paese, g.n))} luoghi={g.luoghi} base={baseDel(g.n)} />
                ))}
              </ol>
            </section>
          ) : null}
        </>
      )}
      <AvvisoAttivita novita={novita} mio={partecipante?.id} />
    </Pagina>
  )
}
