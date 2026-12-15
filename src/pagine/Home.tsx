import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Plane, Clapperboard, Download, ListChecks, Settings2, ShieldCheck, Trophy, UserRound, Vote, Stamp, Languages, Grid3x3, Music, Images, Compass, Sparkles, Luggage, Mail } from 'lucide-react'
import { ambienteCorrente } from '../lib/ambiente'
import { LUOGHI, luoghiDi } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import { urlFoto } from '../lib/luogo'
import { useVoti } from '../lib/useVoti'
import CuriositaDelGiorno from '../componenti/CuriositaDelGiorno'
import AttivaImpronta from '../componenti/AttivaImpronta'
import ConsiglioSettimana from '../componenti/ConsiglioSettimana'
import TitoloGradiente from '../componenti/TitoloGradiente'

const PARTENZA = new Date('2027-08-15T00:00:00+02:00')
/** Il luogo che fa da copertina a ogni paese. */
const SIMBOLO: Record<Paese, string> = { ny: 'empire-state-building', mx: 'chichen-itza' }
const PAESI: { paese: Paese; nome: string; sotto: string }[] = [
  { paese: 'ny', nome: 'New York', sotto: '4 giorni nella città che non dorme mai' },
  { paese: 'mx', nome: 'Messico', sotto: '10 giorni tra cenote, piramidi e Caraibi' },
]

/** Home: saluto, conto alla rovescia, voto, i due paesi del viaggio e promemoria di installazione. */
export default function Home({ nome, isAdmin = false }: { nome: string; isAdmin?: boolean }) {
  const ambiente = ambienteCorrente()
  const daInstallare = !ambiente.installata && ambiente.os !== 'altro'
  const { voti, stato } = useVoti()
  const giorni = Math.max(0, Math.ceil((PARTENZA.getTime() - Date.now()) / 86_400_000))

  const conteggio = (p: Paese) => {
    const delPaese = LUOGHI.filter((l) => l.paese === p)
    return { votati: delPaese.filter((l) => voti.has(l.slug)).length, totale: delPaese.length }
  }
  const ny = conteggio('ny')
  const mx = conteggio('mx')
  const prossimo: Paese = ny.votati < ny.totale ? 'ny' : 'mx'
  const finito = ny.votati >= ny.totale && mx.votati >= mx.totale

  return (
    <main className="min-h-dvh bg-notte px-6 pb-12 pt-[max(3rem,env(safe-area-inset-top))]">
      <TitoloGradiente className="text-6xl">NYC × Mexico</TitoloGradiente>
      <div className="mt-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-2xl font-semibold">Ciao {nome}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-white/60">Estate 2027 · 5 viaggiatori</p>
        </div>
        <p className="text-right leading-none">
          <span className="gradiente-tramonto font-titolo text-5xl">{giorni}</span>
          <span className="block text-[10px] uppercase tracking-[0.2em] text-white/60">giorni alla partenza</span>
        </p>
      </div>

      {daInstallare && (
        <Link to="/installa" className="mt-8 flex items-center gap-3 rounded-2xl bg-superficie p-4 font-semibold ring-1 ring-fucsia/60">
          <Download className="shrink-0 text-fucsia" aria-hidden /> Salva l'app sul telefono
        </Link>
      )}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mt-8 overflow-hidden rounded-3xl bg-gradient-to-br from-fucsia/30 via-superficie to-turchese/25 p-5 ring-1 ring-fucsia/40"
        aria-label="Il voto"
      >
        <Vote className="absolute -right-3 -top-3 size-24 text-white/10" aria-hidden />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-arancio">
          {stato && !stato.votazioneAperta ? 'Votazione chiusa' : 'Il voto è aperto'}
        </p>
        <p className="mt-1 font-titolo text-3xl uppercase leading-none">{finito ? 'Hai votato tutto!' : 'Dove andiamo?'}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {([['New York', ny], ['Messico', mx]] as const).map(([n, c]) => (
            <div key={n} className="rounded-2xl bg-notte/50 p-3">
              <p className="text-xs text-white/60">{n}</p>
              <p className="font-titolo text-2xl tabular-nums">{`${c.votati}/${c.totale}`}</p>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-fucsia to-arancio" style={{ width: `${c.totale ? (c.votati / c.totale) * 100 : 0}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {!finito && (
            <Link to={`/vota/${prossimo}`} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-notte">
              Continua a votare <ArrowRight size={16} aria-hidden />
            </Link>
          )}
          <Link to={`/classifica/${prossimo}`} className="inline-flex items-center gap-2 rounded-full bg-notte/60 px-4 py-2.5 text-sm font-bold ring-1 ring-white/15">
            <Trophy size={16} className="text-arancio" aria-hidden /> Classifica
          </Link>
          <Link to={`/miei-voti/${prossimo}`} className="inline-flex items-center gap-2 rounded-full bg-notte/60 px-4 py-2.5 text-sm font-bold ring-1 ring-white/15">
            <ListChecks size={16} className="text-turchese" aria-hidden /> I miei voti
          </Link>
        </div>
      </motion.section>

      <AttivaImpronta />
      <ConsiglioSettimana />

      <CuriositaDelGiorno />

      <Link to="/itinerario/ny" className="mt-4 flex items-center gap-4 rounded-3xl bg-gradient-to-r from-turchese/25 to-fucsia/20 p-5 ring-1 ring-turchese/30">
        <CalendarDays size={30} className="shrink-0 text-turchese" aria-hidden />
        <span className="flex-1">
          <span className="block font-titolo text-2xl uppercase leading-none">L'itinerario</span>
          <span className="text-sm text-white/70">Giorno per giorno, dai vostri voti. Tutti possono modificarlo.</span>
        </span>
        <ArrowRight size={20} aria-hidden />
      </Link>

      <div className="mt-8 flex flex-col gap-4">
        {PAESI.map(({ paese, nome: nomePaese, sotto }, i) => {
          const luoghi = luoghiDi(paese)
          const foto = (luoghi.find((l) => l.slug === SIMBOLO[paese]) ?? luoghi.find((l) => l.categoria === 'luogo') ?? luoghi[0])?.foto[0]
          return (
            <motion.div key={paese} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.12 }}>
              <Link to={`/luoghi/${paese}`} className="group relative block h-52 overflow-hidden rounded-3xl bg-superficie ring-1 ring-white/10">
                {foto && <img src={urlFoto(foto.file, true)} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-notte via-notte/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
                  <div>
                    <h2 className="font-titolo text-5xl uppercase leading-none tracking-wide">{nomePaese}</h2>
                    <p className="mt-1 text-sm text-white/75">{sotto}</p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-notte"><ArrowRight aria-hidden /></span>
                </div>
              </Link>
            </motion.div>
          )
        })}
      </div>

      <nav aria-label="Altro" className="mt-10 grid grid-cols-2 gap-2 text-sm">
        <Link to="/in-viaggio" className="col-span-2 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-turchese/25 to-fucsia/20 p-3 font-semibold ring-1 ring-turchese/50"><Compass size={16} className="text-turchese" aria-hidden /> In viaggio: prossima tappa e meteo</Link>
        <Link to="/passaporto" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 font-semibold ring-1 ring-fucsia/40"><Stamp size={16} className="text-fucsia" aria-hidden /> Passaporto</Link>
        <Link to="/punti" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 font-semibold ring-1 ring-arancio/40"><Trophy size={16} className="text-arancio" aria-hidden /> Punti</Link>
        <Link to="/parole" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 font-semibold ring-1 ring-turchese/40"><Languages size={16} className="text-turchese" aria-hidden /> Parola del giorno</Link>
        <Link to="/bingo" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 font-semibold ring-1 ring-white/20"><Grid3x3 size={16} className="text-arancio" aria-hidden /> Bingo</Link>
        <Link to="/cartolina" className="col-span-2 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-arancio/25 to-fucsia/20 p-3 font-semibold ring-1 ring-arancio/40"><Mail size={16} className="text-arancio" aria-hidden /> Manda una cartolina</Link>
        <Link to="/album" className="col-span-2 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-fucsia/20 to-arancio/20 p-3 font-semibold ring-1 ring-fucsia/40"><Images size={16} className="text-fucsia" aria-hidden /> Album del viaggio</Link>
        <Link to="/colonna-sonora/ny" className="col-span-2 flex items-center gap-2 rounded-2xl bg-superficie p-3 font-semibold ring-1 ring-[#1DB954]/50"><Music size={16} className="text-[#1DB954]" aria-hidden /> Colonna sonora del viaggio</Link>
        <Link to="/pronti" className="col-span-2 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-turchese/20 to-arancio/20 p-3 font-semibold ring-1 ring-turchese/40"><Luggage size={16} className="text-turchese" aria-hidden /> Pronti a partire: documenti e valigia</Link>
        <Link to="/prenotazioni" className="col-span-2 flex items-center gap-2 rounded-2xl bg-superficie p-3 font-semibold ring-1 ring-turchese/40"><Plane size={16} className="text-turchese" aria-hidden /> Prenotazioni: voli, hotel, biglietti</Link>
        <Link to="/chi-sei" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 ring-1 ring-white/10"><UserRound size={16} className="text-fucsia" aria-hidden /> Il mio profilo</Link>
        <Link to="/il-nostro-viaggio" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 ring-1 ring-white/10"><Sparkles size={16} className="text-arancio" aria-hidden /> Il nostro viaggio</Link>
        <Link to="/trailer" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 ring-1 ring-white/10"><Clapperboard size={16} className="text-arancio" aria-hidden /> Rivedi il trailer</Link>
        {isAdmin && <Link to="/admin" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 ring-1 ring-white/10"><ShieldCheck size={16} className="text-turchese" aria-hidden /> Admin</Link>}
        <Link to="/crediti" className="flex items-center gap-2 rounded-2xl bg-superficie p-3 text-white/70 ring-1 ring-white/10"><Settings2 size={16} aria-hidden /> Crediti foto</Link>
      </nav>
    </main>
  )
}
