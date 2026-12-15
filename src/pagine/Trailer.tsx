import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { BookImage, CalendarDays, Headphones, Heart, Map, Stamp, Users, Volume2, VolumeX } from 'lucide-react'
import { LUOGHI } from '../contenuti/catalogo'
import type { Luogo } from '../contenuti/tipi'
import { useSessione } from '../lib/SessioneContext'
import { useApiVoti } from '../lib/ApiVotiContext'
import { urlFoto } from '../lib/luogo'
import TitoloGradiente from '../componenti/TitoloGradiente'
import { useMusica } from '../riepilogo/useMusica'
import { segnaTrailerVisto } from '../lib/trailer'

const PARTENZA = new Date('2027-08-15T00:00:00+02:00')
const FOTO_NY = ['empire-state-building', 'statua-della-liberta-ellis-island', 'ponte-di-brooklyn', 'times-square', 'central-park']
const FOTO_MX = ['chichen-itza', 'cenote-suytun', 'tulum-zona-archeologica', 'isla-mujeres', 'laguna-bacalar']
const VIAGGIATORI = ['Ciccio', 'Caterina', 'Biagio', 'Vanessa', 'Aurora']

type Scena = { durata: number; contenuto: ReactNode; sfondo?: Luogo; /** Da qui parte la musica del Messico. */ messico?: boolean }

function scegliFoto(preferiti: string[], paese: 'ny' | 'mx', n: number): Luogo[] {
  const conFoto = LUOGHI.filter((l) => l.paese === paese && l.foto.length > 0)
  const scelti = preferiti.map((s) => conFoto.find((l) => l.slug === s)).filter((l): l is Luogo => !!l)
  for (const l of conFoto) if (scelti.length < n && !scelti.includes(l)) scelti.push(l)
  return scelti.slice(0, n)
}

function Funzione({ icona: Icona, titolo, testo, colore }: { icona: typeof Heart; titolo: string; testo: string; colore: string }) {
  return (
    <div className="flex flex-col items-center px-8 text-center">
      <motion.span
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 12 }}
        className="grid size-28 place-items-center rounded-[2rem]"
        style={{ background: colore, boxShadow: `0 0 80px ${colore}88` }}
      >
        <Icona size={56} className="text-notte" aria-hidden />
      </motion.span>
      <motion.p initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }} className="mt-8 font-titolo text-6xl uppercase leading-none">{titolo}</motion.p>
      <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 }} className="mt-4 max-w-xs text-lg text-white/80">{testo}</motion.p>
    </div>
  )
}

function Cartolina({ luogo, paese }: { luogo: Luogo; paese: string }) {
  return (
    <div className="absolute inset-x-0 bottom-24 px-8">
      <motion.p initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="text-xs font-bold uppercase tracking-[0.3em] text-arancio">{paese}</motion.p>
      <motion.p initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35 }} className="mt-1 font-titolo text-6xl uppercase leading-[0.95]">{luogo.nome}</motion.p>
    </div>
  )
}

/** Trailer di circa un minuto: animazione nell'app (foto con effetto Ken Burns, titoli, funzioni), saltabile e rivedibile. */
export default function Trailer() {
  const { partecipante, aggiorna } = useSessione()
  const api = useApiVoti()
  const naviga = useNavigate()
  const [n, setN] = useState(0)
  const finito = useRef(false)
  // Spunta "Non mostrarlo più all'apertura": è il campo trailerVisto del profilo.
  const [nonPiu, setNonPiu] = useState(!!partecipante?.trailerVisto)

  const scene = useMemo<Scena[]>(() => {
    const ny = scegliFoto(FOTO_NY, 'ny', 3)
    const mx = scegliFoto(FOTO_MX, 'mx', 3)
    const giorni = Math.max(0, Math.ceil((PARTENZA.getTime() - Date.now()) / 86_400_000))
    return [
      {
        durata: 5000,
        contenuto: (
          <div className="px-8 text-center">
            <motion.p initial={{ letterSpacing: '1em', opacity: 0 }} animate={{ letterSpacing: '0.3em', opacity: 1 }} transition={{ duration: 1.2 }} className="text-sm font-bold uppercase text-white/70">Estate 2027</motion.p>
            <motion.div initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1, delay: 0.3 }}>
              <TitoloGradiente className="mt-4 text-8xl">NYC × Mexico</TitoloGradiente>
            </motion.div>
          </div>
        ),
      },
      {
        durata: 5000,
        contenuto: (
          <div className="px-8 text-center">
            <Users size={48} className="mx-auto text-turchese" aria-hidden />
            <p className="mt-6 font-titolo text-6xl uppercase leading-none">5 viaggiatori.<br /><span className="gradiente-tramonto">1 viaggio.</span></p>
            <ul className="mt-8 flex flex-wrap justify-center gap-2">
              {VIAGGIATORI.map((v, i) => (
                <motion.li key={v} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 + i * 0.15 }} className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">{v}</motion.li>
              ))}
            </ul>
          </div>
        ),
      },
      ...ny.map((l) => ({ durata: 4000, sfondo: l, contenuto: <Cartolina luogo={l} paese="New York" /> })),
      { durata: 4500, contenuto: <Funzione icona={Heart} titolo="Vota" testo="Scorri le carte: a destra ti piace, a sinistra salti, in alto è imperdibile." colore="#FF4FA0" /> },
      { durata: 4500, contenuto: <Funzione icona={Map} titolo="Itinerario" testo="I luoghi più votati diventano i giorni del viaggio. E lo modificate insieme." colore="#FFB13B" /> },
      { durata: 4500, contenuto: <Funzione icona={Headphones} titolo="Audioguide" testo="Storie e curiosità di ogni tappa, da ascoltare sul posto." colore="#28E0C8" /> },
      { durata: 4500, contenuto: <Funzione icona={Stamp} titolo="Passaporto" testo="Un timbro per ogni luogo visitato, quiz, sfide e parole del giorno." colore="#8A5CFF" /> },
      { durata: 4500, contenuto: <Funzione icona={BookImage} titolo="Album" testo="Le foto di tutti in un unico posto, giorno per giorno." colore="#FF7A3D" /> },
      ...mx.map((l, i) => ({ durata: 4000, sfondo: l, messico: i === 0, contenuto: <Cartolina luogo={l} paese="Messico" /> })),
      {
        durata: 6000,
        contenuto: (
          <div className="px-8 text-center">
            <CalendarDays size={48} className="mx-auto text-arancio" aria-hidden />
            <p className="mt-6 text-sm font-bold uppercase tracking-[0.3em] text-white/70">Si parte il 15 agosto 2027</p>
            <motion.p initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120 }} className="mt-4 font-titolo text-[7rem] leading-none">
              <span className="gradiente-tramonto">{giorni}</span>
            </motion.p>
            <p className="font-titolo text-3xl uppercase">giorni alla partenza</p>
          </div>
        ),
      },
      { durata: 0, contenuto: null },
    ]
  }, [])

  const fine = useCallback(async () => {
    if (finito.current || !partecipante) return
    finito.current = true
    segnaTrailerVisto()
    if (nonPiu !== partecipante.trailerVisto) {
      try {
        await api.salvaProfilo({ avatar: partecipante.avatar, colore: partecipante.colore, preferenze: partecipante.preferenze, trailerVisto: nonPiu })
      } catch { /* se non si salva, resta la scelta di prima: nessun danno */ }
      aggiorna({ trailerVisto: nonPiu })
    }
    naviga(partecipante.avatar ? '/' : '/chi-sei', { replace: true })
  }, [api, aggiorna, naviga, partecipante, nonPiu])

  const ultima = n === scene.length - 1
  useEffect(() => {
    if (ultima) return
    const t = setTimeout(() => setN((x) => Math.min(x + 1, scene.length - 1)), scene[n].durata)
    return () => clearTimeout(t)
  }, [n, ultima, scene])

  const scena = scene[n]
  // Musica: Rhapsody in Blue per New York, Cielito Lindo dalla prima cartolina del Messico. Parte al primo tocco (l'iPhone lo richiede).
  const totale = useMemo(() => scene.reduce((t, s) => t + s.durata, 0), [scene])
  const cambio = useMemo(() => { const k = scene.findIndex((s) => s.messico); return k < 0 ? totale / 2 : scene.slice(0, k).reduce((t, s) => t + s.durata, 0) }, [scene, totale])
  const posizione = useMemo(() => scene.slice(0, n).reduce((t, s) => t + s.durata, 0), [scene, n])
  const { muto, suona, avvia, cambiaMuto } = useMusica({ ordine: 'ny-mx', cambio, totale, posizione })
  return (
    <main onClick={() => { if (!muto) avvia() }} className="fixed inset-0 overflow-hidden bg-notte text-white">
      <AnimatePresence mode="sync">
        {scena.sfondo?.foto[0] && (
          <motion.img
            key={scena.sfondo.slug}
            src={urlFoto(scena.sfondo.foto[0].file)}
            alt=""
            className="absolute inset-0 size-full object-cover"
            initial={{ opacity: 0, scale: 1.25, x: n % 2 ? '-4%' : '4%' }}
            animate={{ opacity: 1, scale: 1.05, x: '0%' }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 0.6 }, default: { duration: scena.durata / 1000 + 0.6, ease: 'linear' } }}
          />
        )}
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-notte via-notte/30 to-notte/60" />

      <div className="absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex gap-1 px-3">
        {scene.slice(0, -1).map((s, i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
            {i < n && <span className="block h-full w-full bg-white" />}
            {i === n && <motion.span className="block h-full bg-white" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: s.durata / 1000, ease: 'linear' }} />}
          </span>
        ))}
      </div>
      <button type="button" onClick={() => void fine()} className="absolute right-4 top-[max(1.75rem,calc(env(safe-area-inset-top)+1rem))] z-30 rounded-full bg-white/15 px-4 py-1.5 text-sm font-bold backdrop-blur">
        Salta
      </button>
      <button type="button" onClick={(e) => { e.stopPropagation(); cambiaMuto() }} aria-label={suona ? 'Togli la musica' : 'Metti la musica'}
        className="absolute left-4 top-[max(1.75rem,calc(env(safe-area-inset-top)+1rem))] z-30 flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold backdrop-blur">
        {suona ? <Volume2 size={18} /> : <><VolumeX size={18} className="text-white/70" />{!muto && <span>Tocca per la musica</span>}</>}
      </button>

      <label onClick={(e) => e.stopPropagation()} className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur">
        <input type="checkbox" checked={nonPiu} onChange={(e) => setNonPiu(e.target.checked)} className="size-4 accent-fucsia" />
        Non mostrarlo più all'apertura
      </label>

      <AnimatePresence mode="wait">
        <motion.div
          key={n}
          className="absolute inset-0 z-10 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
        >
          {ultima ? (
            <div className="px-8 text-center">
              <TitoloGradiente className="text-7xl">Pronti?</TitoloGradiente>
              <p className="mt-4 text-lg text-white/80">{partecipante?.avatar ? 'Bentornato a bordo.' : 'Prima di tutto: chi sei tu?'}</p>
              <motion.button
                type="button"
                onClick={() => void fine()}
                className="mt-10 rounded-full bg-gradient-to-r from-fucsia via-arancio to-turchese px-10 py-4 text-lg font-extrabold text-notte"
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
              >
                {partecipante?.avatar ? 'Entra' : 'Iniziamo'}
              </motion.button>
            </div>
          ) : (
            scena.contenuto
          )}
        </motion.div>
      </AnimatePresence>

      {!ultima && (
        <>
          <button type="button" aria-label="Scena precedente" className="absolute inset-y-0 left-0 z-10 w-1/3" onClick={() => setN((x) => Math.max(0, x - 1))} />
          <button type="button" aria-label="Scena successiva" className="absolute inset-y-0 right-0 z-10 w-2/3" onClick={() => setN((x) => Math.min(x + 1, scene.length - 1))} />
        </>
      )}
    </main>
  )
}
