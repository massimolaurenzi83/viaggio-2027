import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowLeft, Clock, Map as MappaIcona, Navigation, Sparkles, Stamp } from 'lucide-react'
import { luogoPerSlug } from '../contenuti/catalogo'
import type { Luogo } from '../contenuti/tipi'
import { useItinerario } from '../lib/useItinerario'
import { etichettaData, linkPortamiLi } from '../lib/itinerario'
import { urlFoto } from '../lib/luogo'
import { FUSO_PAESE, giornoDiViaggio, prossimaTappa, tappeNelTempo, type Prossima } from '../viaggio/oggi'
import { caricaMeteo, descriviMeteo, meteoAllOra, type Meteo } from '../viaggio/meteo'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'

const NOME_PAESE = { ny: 'New York', mx: 'Messico' }
const MOMENTO = { mattina: 'Mattina', pomeriggio: 'Pomeriggio', sera: 'Sera' }
const sistema = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'altro')
const fusoDi = (v: { slug: string; paese: 'ny' | 'mx' }) => luogoPerSlug(v.slug)?.fuso ?? FUSO_PAESE[v.paese]
const oraLocale = (d: Date, fuso: string) => new Intl.DateTimeFormat('it-IT', { timeZone: fuso, hour: '2-digit', minute: '2-digit' }).format(d)

function traQuanto(da: Date, a: Date): string {
  const min = Math.round((a.getTime() - da.getTime()) / 60000)
  if (min <= 0) return 'Adesso'
  if (min < 60) return `tra ${min} min`
  const h = Math.floor(min / 60), m = min % 60
  if (h >= 24) { const g = Math.round(h / 24); return g === 1 ? 'tra 1 giorno' : `tra ${g} giorni` }
  return m ? `tra ${h} h ${m} min` : `tra ${h} h`
}

function MeteoVisita({ luogo, tappa }: { luogo: Luogo; tappa: Prossima }) {
  const [meteo, setMeteo] = useState<Meteo | null>(null)
  // Dipende solo da valori semplici: l'orologio della pagina scatta ogni 30 s ma la tappa resta la stessa (niente download ripetuti in roaming).
  const { lat, lng } = luogo.posizione
  const { fuso, data } = tappa
  const inizio = tappa.inizio.getTime()
  useEffect(() => {
    let vivo = true
    setMeteo(null)
    void caricaMeteo(lat, lng, fuso).then((r) => {
      if (vivo) setMeteo(r ? meteoAllOra(r, data, oraLocale(new Date(inizio), fuso)) : null)
    })
    return () => { vivo = false }
  }, [lat, lng, fuso, data, inizio])
  if (!meteo) return null
  const d = descriviMeteo(meteo.codice)
  return (
    <p className="mt-2 flex items-center gap-2 text-sm">
      <span className="text-xl" aria-hidden>{d.emoji}</span>
      <b>{meteo.temperatura}°</b> {d.testo}{meteo.pioggia >= 30 && <span className="text-turchese"> · pioggia {meteo.pioggia}%</span>}
    </p>
  )
}

/** Modalità "In viaggio": la prossima tappa con conto alla rovescia e meteo, poi il resto della giornata. */
export default function InViaggio({ ora: oraFissa }: { ora?: Date }) {
  const { pronto, voci, impostazioni } = useItinerario()
  const [adesso, setAdesso] = useState(() => oraFissa ?? new Date())
  useEffect(() => {
    if (oraFissa) return
    const t = setInterval(() => setAdesso(new Date()), 30_000)
    return () => clearInterval(t)
  }, [oraFissa])
  const ora = oraFissa ?? adesso

  const dove = impostazioni ? giornoDiViaggio(ora, impostazioni) : null
  const prossima = useMemo(() => (impostazioni ? prossimaTappa(voci, impostazioni, ora, fusoDi) : null), [voci, impostazioni, ora])
  const poi = useMemo(() => {
    if (!impostazioni || !prossima) return []
    return tappeNelTempo(voci, impostazioni, fusoDi)
      .filter((t) => t.voce.id !== prossima.voce.id && t.data === prossima.data && t.inizio >= prossima.inizio)
  }, [voci, impostazioni, prossima])
  const luogo = prossima ? luogoPerSlug(prossima.voce.slug) : undefined
  // Le altre tappe sono quelle del giorno della prossima: se è domani, l'elenco non può chiamarsi "oggi".
  const titoloPoi = useMemo(() => {
    if (!prossima) return 'Poi oggi'
    const oggi = new Intl.DateTimeFormat('sv', { timeZone: prossima.fuso }).format(ora)
    const giorni = Math.round((Date.parse(prossima.data) - Date.parse(oggi)) / 86400000)
    return giorni <= 0 ? 'Poi oggi' : giorni === 1 ? 'Poi domani' : 'Poi lo stesso giorno'
  }, [prossima, ora])

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">In viaggio</TitoloGradiente>
      {!pronto || !impostazioni || !dove ? (
        <div className="mt-8 h-40 animate-pulse rounded-3xl bg-white/5" aria-busy="true" />
      ) : dove === 'prima' ? (
        <p className="mt-4 text-lg text-white/80">
          {(() => {
            const primo = impostazioni.ordine === 'mx-ny' ? 'mx' : 'ny'
            const oggi = new Intl.DateTimeFormat('sv', { timeZone: FUSO_PAESE[primo] }).format(ora)
            const n = Math.round((Date.parse(`${impostazioni.dataInizio}T12:00:00Z`) - Date.parse(`${oggi}T12:00:00Z`)) / 86400000)
            return n === 1 ? 'Si parte domani!' : `Mancano ${n} giorni alla partenza.`
          })()}{' '}
          Qui, durante il viaggio, troverete la prossima tappa con il meteo e il conto alla rovescia.
        </p>
      ) : dove === 'dopo' && !prossima ? (
        <div className="mt-6">
          <p className="text-lg text-white/80">Il viaggio è finito. Ma resta tutto qui: album, punti, timbri.</p>
          <Link to="/il-nostro-viaggio" className="mt-6 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia to-arancio py-4 font-titolo text-xl uppercase text-notte">
            <Sparkles size={20} aria-hidden /> Il nostro viaggio
          </Link>
        </div>
      ) : (
        <>
          {typeof dove === 'object' && (
            <p className="mt-2 text-sm font-bold uppercase tracking-widest text-arancio">
              {`${NOME_PAESE[dove.paese]} · giorno ${dove.giorno}`}
            </p>
          )}
          {!prossima || !luogo ? (
            <p className="mt-6 text-white/70">Nessuna tappa in programma da qui in avanti: aprite l'itinerario per aggiungerne.</p>
          ) : (
            <motion.section aria-label="Prossima tappa" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              className="relative mt-5 overflow-hidden rounded-3xl ring-1 ring-fucsia/40">
              {luogo.foto[0] && <img src={urlFoto(luogo.foto[0].file)} alt="" className="absolute inset-0 size-full object-cover opacity-45" />}
              <div className="relative bg-gradient-to-t from-notte via-notte/85 to-notte/20 p-5 pt-24">
                <p className="text-xs font-bold uppercase tracking-widest text-fucsia">Prossima tappa</p>
                <h2 className="mt-1 font-titolo text-4xl uppercase leading-none">{luogo.nome}</h2>
                <p className="mt-2 flex items-center gap-2 text-sm text-white/85">
                  <Clock size={15} aria-hidden />
                  {`${MOMENTO[prossima.voce.momento]} · ${etichettaData(new Date(`${prossima.data}T12:00:00Z`))} · `}
                  <b className="text-arancio">{traQuanto(ora, prossima.inizio)}</b>
                </p>
                <MeteoVisita key={prossima.voce.id} luogo={luogo} tappa={prossima} />
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <a href={linkPortamiLi(luogo, sistema())} target="_blank" rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-full bg-white py-3 text-sm font-bold text-notte"><Navigation size={16} aria-hidden /> Portami lì</a>
                  <Link to={`/luogo/${luogo.slug}`} className="flex items-center justify-center gap-1.5 rounded-full py-3 text-center text-sm font-bold ring-1 ring-white/30">
                    <Stamp size={16} aria-hidden /> Timbro, audioguida e giochi
                  </Link>
                </div>
              </div>
            </motion.section>
          )}
          {poi.length > 0 && (
            <section aria-label={titoloPoi} className="mt-6">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-arancio">{titoloPoi}</h2>
              <ul className="mt-2 flex flex-col gap-2">
                {poi.map((t) => (
                  <li key={t.voce.id}>
                    <Link to={`/luogo/${t.voce.slug}`} className="flex items-center gap-3 rounded-2xl bg-superficie p-3 ring-1 ring-white/10">
                      <span className="w-20 text-xs uppercase text-white/50">{MOMENTO[t.voce.momento]}</span>
                      <span className="font-semibold">{luogoPerSlug(t.voce.slug)?.nome ?? t.voce.slug}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <details className="mt-8 rounded-2xl bg-superficie p-4 ring-1 ring-white/10">
            <summary className="flex cursor-pointer items-center gap-2 font-semibold"><MappaIcona size={16} className="text-turchese" aria-hidden /> Mappa offline</summary>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-white/80">
              <li>Con il Wi-Fi dell'hotel apri <b>Google Maps</b>.</li>
              <li>Tocca la tua foto in alto a destra → <b>Mappe offline</b> → <b>Seleziona la tua mappa</b>.</li>
              <li>Inquadra la zona della base (città e dintorni) e tocca <b>Scarica</b>.</li>
              <li>Senza rete Google Maps userà quella mappa, anche per "Portami lì".</li>
            </ol>
          </details>
        </>
      )}
    </Pagina>
  )
}
