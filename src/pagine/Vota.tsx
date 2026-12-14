import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Flame, Heart, ListChecks, Lock, Trophy, Undo2, UtensilsCrossed, X } from 'lucide-react'
import { LUOGHI } from '../contenuti/catalogo'
import type { Luogo, Paese } from '../contenuti/tipi'
import { useVoti } from '../lib/useVoti'
import { urlFoto } from '../lib/luogo'
import { ErroreVotazioneChiusa, etichettaValore, IMPERDIBILE, mazzo, SALTO, type Valore } from '../lib/voti'
import CartaSwipe, { type Gesto } from '../componenti/CartaSwipe'
import Stelle from '../componenti/Stelle'
import BarraVotanti from '../componenti/BarraVotanti'
import TitoloGradiente from '../componenti/TitoloGradiente'

type Voce = { tipo: 'luogo'; luogo: Luogo } | { tipo: 'intermezzo' }
const NOMI: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }
const USCITA: Record<Gesto, { x: number; y: number; rotate: number }> = {
  'mi-piace': { x: 520, y: 40, rotate: 18 },
  salto: { x: -520, y: 40, rotate: -18 },
  imperdibile: { x: 0, y: -900, rotate: 0 },
}

/** Voto a swipe di un paese: prima i luoghi, poi "Da mangiare". */
export default function Vota() {
  const paese: Paese = useParams().paese === 'mx' ? 'mx' : 'ny'
  const naviga = useNavigate()
  const { pronto, errore: erroreCaricamento, voti, stato, avanzamento, disattivati, vota, ricarica } = useVoti()

  const voci = useMemo<Voce[]>(() => {
    const lista = mazzo(LUOGHI, paese, new Map(), false, disattivati)
    const luoghi = lista.filter((l) => l.categoria === 'luogo').map((luogo) => ({ tipo: 'luogo' as const, luogo }))
    const cibi = lista.filter((l) => l.categoria === 'cibo').map((luogo) => ({ tipo: 'luogo' as const, luogo }))
    return luoghi.length && cibi.length ? [...luoghi, { tipo: 'intermezzo' }, ...cibi] : [...luoghi, ...cibi]
  }, [paese, disattivati])
  const totale = voci.filter((v) => v.tipo === 'luogo').length

  const [indice, setIndice] = useState<number | null>(null)
  const [stelle, setStelle] = useState(false)
  const [uscita, setUscita] = useState<Gesto>('salto')
  const [timbro, setTimbro] = useState(false)
  const [messaggio, setMessaggio] = useState<string | null>(null)
  const [inCorso, setInCorso] = useState(false)
  const bloccato = useRef(false)

  // Alla prima apertura si riparte dalla prima carta non ancora votata.
  useEffect(() => {
    if (!pronto || indice !== null) return
    const primo = voci.findIndex((v) => v.tipo === 'luogo' && !voti.has(v.luogo.slug))
    setIndice(primo === -1 ? voci.length : primo)
  }, [pronto, indice, voci, voti])
  useEffect(() => { setIndice(null) }, [paese])

  const chiusa = stato ? !stato.votazioneAperta : false
  const voce = indice !== null ? voci[indice] : undefined
  const prossima = indice !== null ? voci.slice(indice + 1).find((v) => v.tipo === 'luogo') : undefined
  const votati = voci.filter((v) => v.tipo === 'luogo' && voti.has(v.luogo.slug)).length

  async function registra(valore: Valore, gesto: Gesto) {
    if (bloccato.current || !voce || voce.tipo !== 'luogo' || chiusa) return
    bloccato.current = true
    setInCorso(true)
    setMessaggio(null)
    setUscita(gesto)
    if (valore === IMPERDIBILE) { setTimbro(true); setTimeout(() => setTimbro(false), 900) }
    try {
      await vota(voce.luogo.slug, valore)
      setIndice((i) => (i ?? 0) + 1)
    } catch (e) {
      if (e instanceof ErroreVotazioneChiusa) { setMessaggio('La votazione è stata chiusa da Ciccio.'); void ricarica() }
      else if (e instanceof Error && /luogo inesistente/.test(e.message)) setIndice((i) => (i ?? 0) + 1)
      else setMessaggio('Voto non registrato: controlla la connessione e riprova.')
    } finally {
      bloccato.current = false
      setInCorso(false)
    }
  }

  function gesto(g: Gesto) {
    if (g === 'mi-piace') setStelle(true)
    else if (g === 'salto') void registra(SALTO, 'salto')
    else void registra(IMPERDIBILE, 'imperdibile')
  }

  function indietro() {
    if (indice === null) return
    for (let i = indice - 1; i >= 0; i--) {
      if (voci[i].tipo === 'luogo') { setUscita('salto'); setMessaggio(null); setIndice(i); return }
    }
  }

  const testata = (
    <header className="px-5 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        <Link to="/" aria-label="Torna alla home" className="grid size-10 place-items-center rounded-full bg-superficie"><X size={18} aria-hidden /></Link>
        <p className="font-titolo text-2xl uppercase tracking-wide">Vota {NOMI[paese]}</p>
        <span className="min-w-10 text-right text-sm font-bold tabular-nums">{`${votati} / ${totale}`}</span>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-fucsia via-arancio to-turchese" animate={{ width: `${totale ? (votati / totale) * 100 : 0}%` }} />
      </div>
      <div className="mt-3"><BarraVotanti avanzamento={avanzamento} paese={paese} /></div>
    </header>
  )

  if (erroreCaricamento && !pronto) {
    return (
      <main className="grid min-h-dvh place-items-center bg-notte p-8 text-center">
        <div>
          <p className="text-lg">Non riesco a caricare il voto.</p>
          <button type="button" onClick={() => void ricarica()} className="mt-4 rounded-full bg-white px-6 py-3 font-bold text-notte">Riprova</button>
        </div>
      </main>
    )
  }
  if (indice === null) {
    return <div className="grid min-h-dvh place-items-center bg-notte" aria-busy="true"><span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" /></div>
  }

  if (indice >= voci.length) {
    return (
      <main className="flex min-h-dvh flex-col bg-notte">
        {testata}
        <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-8 text-center">
          {Array.from({ length: 18 }, (_, i) => (
            <motion.span
              key={i}
              aria-hidden
              className="absolute size-2 rounded-full"
              style={{ background: ['#FF4FA0', '#FFB13B', '#28E0C8'][i % 3], left: `${(i * 53) % 100}%`, top: '-5%' }}
              animate={{ y: ['0vh', '110vh'], rotate: [0, 360] }}
              transition={{ duration: 2.5 + (i % 5) * 0.4, delay: (i % 7) * 0.2, repeat: Infinity, ease: 'linear' }}
            />
          ))}
          <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 12 }}>
            <Trophy size={72} className="text-arancio" aria-hidden />
          </motion.div>
          <TitoloGradiente className="mt-4 text-5xl">Hai finito {NOMI[paese]}!</TitoloGradiente>
          <p className="mt-3 text-white/70">I tuoi voti sono salvati. Puoi cambiarli quando vuoi.</p>
          <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
            {paese === 'ny' ? (
              <Link to="/vota/mx" className="rounded-full bg-gradient-to-r from-fucsia via-arancio to-turchese py-4 font-extrabold text-notte">Vota il Messico</Link>
            ) : (
              <Link to="/classifica/mx" className="rounded-full bg-gradient-to-r from-fucsia via-arancio to-turchese py-4 font-extrabold text-notte">Vedi la classifica</Link>
            )}
            <Link to={`/classifica/${paese}`} className="rounded-full bg-superficie py-3 font-bold ring-1 ring-white/10">Classifica {NOMI[paese]}</Link>
            <Link to={`/miei-voti/${paese}`} className="inline-flex items-center justify-center gap-2 py-2 text-sm text-white/70"><ListChecks size={16} aria-hidden /> Rivedi i tuoi voti</Link>
          </div>
        </section>
      </main>
    )
  }

  const votoAttuale = voce?.tipo === 'luogo' ? voti.get(voce.luogo.slug) : undefined
  const disattivi = chiusa || inCorso || voce?.tipo !== 'luogo'

  return (
    <main className="flex min-h-dvh flex-col overflow-hidden bg-notte">
      {testata}

      {chiusa && (
        <p className="mx-5 mt-3 flex items-center gap-2 rounded-2xl bg-arancio/15 p-3 text-sm text-arancio">
          <Lock size={16} aria-hidden /> La votazione è chiusa: puoi guardare, non votare.
        </p>
      )}

      <section className="relative mx-5 mt-4 flex-1" style={{ minHeight: 420 }}>
        {prossima?.tipo === 'luogo' && voce?.tipo === 'luogo' && (
          <div aria-hidden className="absolute inset-0 scale-[0.94] overflow-hidden rounded-[2rem] opacity-60 ring-1 ring-white/10" style={{ transform: 'translateY(14px) scale(0.94)' }}>
            {prossima.luogo.foto[0] && <img src={urlFoto(prossima.luogo.foto[0].file, true)} alt="" className="size-full object-cover" />}
            <div className="absolute inset-0 bg-notte/50" />
          </div>
        )}
        <AnimatePresence initial={false} custom={uscita}>
          {voce?.tipo === 'luogo' ? (
            <motion.div
              key={voce.luogo.slug}
              className="absolute inset-0"
              initial={{ scale: 0.94, y: 14, opacity: 0.6 }}
              animate={{ scale: 1, y: 0, opacity: 1, x: 0, rotate: 0 }}
              exit={{ ...USCITA[uscita], opacity: 0, transition: { duration: 0.35 } }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            >
              <CartaSwipe luogo={voce.luogo} attiva={!disattivi} onGesto={gesto} onApri={() => naviga(`/luogo/${voce.luogo.slug}`)} />
            </motion.div>
          ) : (
            <motion.div
              key="intermezzo"
              className="absolute inset-0 flex flex-col items-center justify-center rounded-[2rem] bg-gradient-to-br from-arancio/30 via-superficie to-fucsia/25 p-8 text-center ring-1 ring-arancio/40"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ y: -600, opacity: 0 }}
            >
              <UtensilsCrossed size={56} className="text-arancio" aria-hidden />
              <TitoloGradiente livello={2} className="mt-4 text-5xl">Ora: da mangiare</TitoloGradiente>
              <p className="mt-3 text-white/75">Stesso gioco, ma con il cibo. Preparate lo stomaco.</p>
              <button type="button" onClick={() => setIndice((i) => (i ?? 0) + 1)} className="mt-8 rounded-full bg-white px-8 py-3 font-extrabold text-notte">Continua</button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {timbro && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-1/3 z-20 mx-auto w-fit -rotate-12 rounded-2xl border-[6px] border-fucsia bg-notte/40 px-6 py-2 font-titolo text-5xl uppercase text-fucsia"
              initial={{ scale: 3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            >
              Imperdibile
            </motion.span>
          )}
        </AnimatePresence>
      </section>

      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <p className="h-5 text-center text-xs text-white/60" aria-live="polite">
          {messaggio ?? (votoAttuale !== undefined ? `Il tuo voto: ${etichettaValore(votoAttuale)}` : '')}
        </p>
        <div className="mt-2 flex items-center justify-center gap-5">
          <button type="button" onClick={indietro} aria-label="Indietro" className="grid size-11 place-items-center rounded-full bg-superficie text-white/70 ring-1 ring-white/10 active:scale-90">
            <Undo2 size={18} aria-hidden />
          </button>
          <button type="button" aria-label="Salto" disabled={disattivi} onClick={() => void registra(SALTO, 'salto')} className="grid size-16 place-items-center rounded-full bg-superficie text-white ring-2 ring-white/30 transition active:scale-90 disabled:opacity-40">
            <X size={30} aria-hidden />
          </button>
          <button type="button" aria-label="Imperdibile" disabled={disattivi} onClick={() => void registra(IMPERDIBILE, 'imperdibile')} className="grid size-14 place-items-center rounded-full bg-fucsia text-notte shadow-[0_0_30px_rgba(255,79,160,0.5)] transition active:scale-90 disabled:opacity-40">
            <Flame size={26} aria-hidden />
          </button>
          <button type="button" aria-label="Mi piace" disabled={disattivi} onClick={() => setStelle(true)} className="grid size-16 place-items-center rounded-full bg-turchese text-notte shadow-[0_0_30px_rgba(40,224,200,0.45)] transition active:scale-90 disabled:opacity-40">
            <Heart size={30} className="fill-current" aria-hidden />
          </button>
          <Link to={`/miei-voti/${paese}`} aria-label="I miei voti" className="grid size-11 place-items-center rounded-full bg-superficie text-white/70 ring-1 ring-white/10 active:scale-90">
            <ListChecks size={18} aria-hidden />
          </Link>
        </div>
      </div>

      {stelle && voce?.tipo === 'luogo' && (
        <Stelle
          nome={voce.luogo.nome}
          onAnnulla={() => setStelle(false)}
          onScegli={(n) => { setStelle(false); void registra(n, 'mi-piace') }}
        />
      )}
    </main>
  )
}

