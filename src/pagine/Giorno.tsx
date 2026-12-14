import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { AnimatePresence, motion, Reorder } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowUp, ChevronLeft, ChevronRight, Clock, GripVertical, Lock, MoveRight, Navigation, Plus, Trash2, X } from 'lucide-react'
import { luoghiDi, luogoPerSlug } from '../contenuti/catalogo'
import type { Luogo, Paese } from '../contenuti/tipi'
import { useApiItinerario } from '../lib/ApiItinerarioContext'
import { useItinerario } from '../lib/useItinerario'
import { useSessione } from '../lib/SessioneContext'
import { cambioOrologio, dataDelGiorno, etichettaData, GIORNI, linkPortamiLi, type Voce } from '../lib/itinerario'
import { urlFoto } from '../lib/luogo'
import type { Momento } from '../itinerario/genera'
import { usePrenotazioni } from '../lib/ApiPrenotazioniContext'
import { effetti } from '../prenotazioni/effetti'
import Pagina from '../componenti/Pagina'
import AvvisoAttivita from '../componenti/AvvisoAttivita'

const MappaGiorno = lazy(() => import('../componenti/MappaGiorno'))
const MOMENTI: { valore: Momento; testo: string }[] = [
  { valore: 'mattina', testo: 'Mattina' }, { valore: 'pomeriggio', testo: 'Pomeriggio' }, { valore: 'sera', testo: 'Sera' },
]
const FUSO_PAESE: Record<Paese, string> = { ny: 'America/New_York', mx: 'America/Cancun' }
const sistema = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'altro')

type Foglio = { tipo: 'sposta'; voce: Voce } | { tipo: 'aggiungi'; momento: Momento } | null

function Carta({ voce, luogo, prenotato, primo, ultimo, onSu, onGiu, onSposta, onTogli, onInizioTrascina, onFineTrascina }: {
  voce: Voce; luogo: Luogo; prenotato?: string; primo: boolean; ultimo: boolean; onSu(): void; onGiu(): void; onSposta(): void; onTogli(): void; onInizioTrascina(): void; onFineTrascina(): void
}) {
  return (
    <Reorder.Item value={voce.id} as="li" className="list-none" whileDrag={{ scale: 1.03, zIndex: 10 }} onDragStart={onInizioTrascina} onDragEnd={onFineTrascina}>
      <article aria-label={luogo.nome} className="flex gap-3 rounded-3xl bg-superficie p-3 ring-1 ring-white/10">
        <span className="flex cursor-grab touch-none items-center text-white/30" aria-hidden><GripVertical size={18} /></span>
        <Link to={`/luogo/${luogo.slug}`} className="shrink-0">
          {luogo.foto[0] ? <img src={urlFoto(luogo.foto[0].file, true)} alt="" className="size-20 rounded-2xl object-cover" /> : <span className="block size-20 rounded-2xl bg-white/5" />}
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/luogo/${luogo.slug}`} className="block truncate font-titolo text-xl uppercase leading-tight">{luogo.nome}</Link>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-white/60"><Clock size={12} aria-hidden /> {luogo.durata} · {luogo.zona}</p>
          {prenotato && <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-turchese px-2 py-0.5 text-[11px] font-bold text-notte"><Lock size={11} aria-hidden /> {prenotato}</p>}
          <p className="mt-1 line-clamp-2 text-xs text-turchese">{voce.motivo}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <a href={linkPortamiLi(luogo, sistema())} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-notte"><Navigation size={12} aria-hidden /> Portami lì</a>
            <button type="button" onClick={onSposta} aria-label={`Sposta ${luogo.nome}`} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs ring-1 ring-white/20"><MoveRight size={12} aria-hidden /> Sposta</button>
            <button type="button" onClick={onSu} disabled={primo} aria-label={`${luogo.nome} prima`} className="grid size-6 place-items-center rounded-full ring-1 ring-white/20 disabled:opacity-30"><ArrowUp size={12} aria-hidden /></button>
            <button type="button" onClick={onGiu} disabled={ultimo} aria-label={`${luogo.nome} dopo`} className="grid size-6 place-items-center rounded-full ring-1 ring-white/20 disabled:opacity-30"><ArrowDown size={12} aria-hidden /></button>
            <button type="button" onClick={onTogli} aria-label={`Togli ${luogo.nome}`} className="grid size-6 place-items-center rounded-full text-fucsia ring-1 ring-fucsia/40"><Trash2 size={12} aria-hidden /></button>
          </div>
        </div>
      </article>
    </Reorder.Item>
  )
}

/** Un giorno dell'itinerario: mattina, pomeriggio e sera; riordino, spostamenti, aggiunte, mappa e "Portami lì". */
export default function Giorno() {
  const params = useParams()
  const paese: Paese = params.paese === 'mx' ? 'mx' : 'ny'
  const n = Math.min(Math.max(Number(params.n) || 1, 1), GIORNI[paese])
  const api = useApiItinerario()
  const { partecipante } = useSessione()
  const { pronto, impostazioni, voci, novita, ricarica } = useItinerario()
  const { lista: prenotazioni } = usePrenotazioni()
  const bloccate = impostazioni ? effetti(prenotazioni, impostazioni).bloccate : new Map<string, { data: string; ora: string }>()
  const etichettaPrenotata = (slug: string) => {
    const b = bloccate.get(slug)
    return b ? `Prenotato ${b.data.split('-').reverse().slice(0, 2).join('/')}${b.ora ? ` alle ${b.ora}` : ''}` : undefined
  }
  const [ordini, setOrdiniStato] = useState<Record<string, string[]>>({})
  const ordiniRef = useRef<Record<string, string[]>>({})
  const setOrdini = (f: Record<string, string[]> | ((o: Record<string, string[]>) => Record<string, string[]>)) => {
    ordiniRef.current = typeof f === 'function' ? f(ordiniRef.current) : f
    setOrdiniStato(ordiniRef.current)
  }
  const [foglio, setFoglio] = useState<Foglio>(null)
  const [problema, setProblema] = useState<string | null>(null)

  const delGiorno = useMemo(() => voci.filter((v) => v.paese === paese && v.giorno === n), [voci, paese, n])
  // Mentre si trascina una tappa, gli aggiornamenti in arrivo non devono rimettere l'ordine vecchio sotto il dito.
  const trascina = useRef(false)
  useEffect(() => {
    if (trascina.current) return
    const o: Record<string, string[]> = {}
    for (const m of MOMENTI) o[m.valore] = delGiorno.filter((v) => v.momento === m.valore).sort((a, b) => a.ordine - b.ordine).map((v) => v.id)
    ordiniRef.current = o
    setOrdiniStato(o)
  }, [delGiorno])

  const perId = new Map(delGiorno.map((v) => [v.id, v]))
  const inItinerario = new Set(voci.filter((v) => v.paese === paese).map((v) => v.slug))
  const luoghiDelGiorno = MOMENTI.flatMap((m) => (ordini[m.valore] ?? []).flatMap((id) => luogoPerSlug(perId.get(id)?.slug ?? '') ?? []))

  async function esegui(azione: () => Promise<unknown>) {
    setProblema(null)
    try { await azione() } catch { setProblema('Modifica non salvata: controlla la connessione e riprova.') }
    await ricarica()
  }
  const salvaOrdine = (m: Momento, ids: string[]) => void esegui(() => api.riordina(paese, n, m, ids))
  const salvaSeCambiato = (m: Momento) => {
    const ora = ordiniRef.current[m] ?? []
    const salvato = delGiorno.filter((v) => v.momento === m).sort((a, b) => a.ordine - b.ordine).map((v) => v.id)
    if (ora.join() !== salvato.join()) salvaOrdine(m, ora)
  }
  const scambia = (m: Momento, i: number, j: number) => {
    const ids = [...(ordiniRef.current[m] ?? [])]
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    setOrdini((o) => ({ ...o, [m]: ids }))
    salvaOrdine(m, ids)
  }

  const data = impostazioni ? dataDelGiorno(impostazioni, paese, n) : null
  const fuso = luoghiDelGiorno.find((l) => l.fuso)?.fuso ?? FUSO_PAESE[paese]
  const fusoIeri = (() => {
    if (n === 1) return null
    const ieri = voci.filter((v) => v.paese === paese && v.giorno === n - 1).flatMap((v) => luogoPerSlug(v.slug)?.fuso ?? [])
    return ieri[0] ?? null
  })()
  const avvisoOrologio = data && fusoIeri ? cambioOrologio(fusoIeri, fuso, data) : null

  return (
    <Pagina>
      <Link to={`/itinerario/${paese}`} className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Itinerario</Link>
      <header className="mt-4 flex items-end justify-between">
        <div>
          <p className="font-titolo text-sm uppercase tracking-[0.3em] text-arancio">{data ? etichettaData(data) : ' '}</p>
          <h1 className="gradiente-tramonto pt-[0.12em] font-titolo text-7xl uppercase leading-none">Giorno {n}</h1>
        </div>
        <nav aria-label="Altri giorni" className="flex gap-2">
          {n > 1 && <Link to={`/giorno/${paese}/${n - 1}`} aria-label="Giorno precedente" className="grid size-10 place-items-center rounded-full ring-1 ring-white/20"><ChevronLeft size={20} /></Link>}
          {n < GIORNI[paese] && <Link to={`/giorno/${paese}/${n + 1}`} aria-label="Giorno successivo" className="grid size-10 place-items-center rounded-full ring-1 ring-white/20"><ChevronRight size={20} /></Link>}
        </nav>
      </header>
      {avvisoOrologio && <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-turchese/15 px-4 py-1.5 text-sm font-bold text-turchese"><Clock size={14} aria-hidden /> {avvisoOrologio}</p>}
      {problema && <p role="alert" className="mt-4 text-sm text-fucsia">{problema}</p>}

      {!pronto ? (
        <div className="mt-16 grid place-items-center" aria-busy="true"><span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" /></div>
      ) : (
        <>
          {luoghiDelGiorno.length > 0 && (
            <Suspense fallback={<div className="mt-6 h-56 rounded-3xl bg-superficie" />}>
              <MappaGiorno luoghi={luoghiDelGiorno} />
            </Suspense>
          )}
          {MOMENTI.map((m) => {
            const ids = ordini[m.valore] ?? []
            return (
              <section key={m.valore} aria-label={m.testo} className="mt-8">
                <h2 className="font-titolo text-2xl uppercase tracking-wide text-arancio">{m.testo}</h2>
                <Reorder.Group axis="y" values={ids} as="ol" className="mt-3 flex flex-col gap-3"
                  onReorder={(nuovi: string[]) => setOrdini((o) => ({ ...o, [m.valore]: nuovi }))}>
                  {ids.map((id, i) => {
                    const voce = perId.get(id)
                    const luogo = voce && luogoPerSlug(voce.slug)
                    if (!voce || !luogo) return null
                    return (
                      <Carta key={id} voce={voce} luogo={luogo} prenotato={etichettaPrenotata(luogo.slug)} primo={i === 0} ultimo={i === ids.length - 1}
                        onSu={() => scambia(m.valore, i, i - 1)} onGiu={() => scambia(m.valore, i, i + 1)}
                        onSposta={() => setFoglio({ tipo: 'sposta', voce })} onTogli={() => void esegui(() => api.togli(voce.id))}
                        onInizioTrascina={() => { trascina.current = true }}
                        onFineTrascina={() => { trascina.current = false; salvaSeCambiato(m.valore) }} />
                    )
                  })}
                </Reorder.Group>
                <button type="button" onClick={() => setFoglio({ tipo: 'aggiungi', momento: m.valore })}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/20 py-3 text-sm text-white/60">
                  <Plus size={16} aria-hidden /> Aggiungi un luogo {m.valore === 'sera' ? 'la sera' : `il ${m.valore}`}
                </button>
              </section>
            )
          })}
        </>
      )}

      <AnimatePresence>
        {foglio && (
          <motion.div className="fixed inset-0 z-40 flex items-end bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFoglio(null)}>
            <motion.div role="dialog" aria-label={foglio.tipo === 'sposta' ? 'Sposta la tappa' : 'Aggiungi un luogo'}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[80dvh] w-full overflow-y-auto rounded-t-[2rem] bg-superficie p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center justify-between">
                <h2 className="font-titolo text-2xl uppercase">{foglio.tipo === 'sposta' ? `Sposta ${luogoPerSlug(foglio.voce.slug)?.nome ?? ''}` : 'Aggiungi un luogo'}</h2>
                <button type="button" onClick={() => setFoglio(null)} aria-label="Chiudi" className="grid size-9 place-items-center rounded-full ring-1 ring-white/20"><X size={18} /></button>
              </div>
              {foglio.tipo === 'sposta' ? (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {Array.from({ length: GIORNI[paese] }, (_, i) => i + 1).flatMap((g) => MOMENTI.map((mm) => {
                    const qui = g === foglio.voce.giorno && mm.valore === foglio.voce.momento
                    return (
                      <button key={`${g}-${mm.valore}`} type="button" disabled={qui}
                        onClick={() => { const v = foglio.voce; setFoglio(null); void esegui(() => api.sposta(v.id, g, mm.valore, 0)) }}
                        className="rounded-xl px-2 py-2 text-xs ring-1 ring-white/15 disabled:bg-white disabled:text-notte">
                        <span className="block font-bold">Giorno {g}</span>{mm.testo}
                      </button>
                    )
                  }))}
                </div>
              ) : (
                <ul className="mt-4 flex flex-col gap-2">
                  {luoghiDi(paese).filter((l) => !inItinerario.has(l.slug)).map((l) => (
                    <li key={l.slug}>
                      <button type="button" onClick={() => { const mm = foglio.momento; setFoglio(null); void esegui(() => api.aggiungi(paese, l.slug, n, mm)) }}
                        className="flex w-full items-center gap-3 rounded-2xl p-2 text-left ring-1 ring-white/10">
                        {l.foto[0] && <img src={urlFoto(l.foto[0].file, true)} alt="" className="size-11 rounded-xl object-cover" />}
                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{l.nome}</span><span className="text-xs text-white/55">{l.zona} · {l.durata}</span></span>
                        <Plus size={18} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AvvisoAttivita novita={novita} mio={partecipante?.id} />
    </Pagina>
  )
}
