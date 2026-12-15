import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowLeft, Car, CircleCheck, Clock, Info, Lightbulb, MapPin, MapPinned, ScrollText, Ticket, Wallet } from 'lucide-react'
import { luogoPerSlug } from '../contenuti/catalogo'
import type { Fuso } from '../contenuti/tipi'
import { linkMappa, oraLocale } from '../lib/luogo'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Galleria from '../componenti/Galleria'
import Etichette from '../componenti/Etichette'
import LatoAurora from '../componenti/LatoAurora'
import VideoYoutube from '../componenti/VideoYoutube'
import { usePrenotazioni } from '../lib/ApiPrenotazioniContext'
import { usePartecipanteOpzionale } from '../lib/SessioneContext'
import { AudioguidaScheda } from '../audio/Lettore'
import TimbraPassaporto from '../giochi/TimbraPassaporto'
import Quiz from '../giochi/Quiz'
import SfidaFoto from '../giochi/SfidaFoto'

function Sezione({ titolo, icona, children }: { titolo: string; icona: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-arancio">{icona}{titolo}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function OraLocale({ fuso }: { fuso: Fuso }) {
  const [adesso, setAdesso] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setAdesso(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])
  const { ora, differenza } = oraLocale(fuso, adesso)
  return (
    <p className="mt-5 flex items-center gap-3 rounded-2xl bg-superficie px-4 py-3 ring-1 ring-white/10">
      <Clock size={20} className="shrink-0 text-turchese" aria-hidden />
      <span className="leading-tight">
        <span className="text-sm">Ora locale </span><strong className="text-lg tabular-nums">{ora}</strong>
        <span className="block text-xs text-white/60">{differenza}</span>
      </span>
    </p>
  )
}

const pulsante = 'inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold transition active:scale-95'

/** Scheda completa di un luogo. */
export default function Scheda() {
  const luogo = luogoPerSlug(useParams().slug ?? '')
  const { lista } = usePrenotazioni()
  const preferita = usePartecipanteOpzionale()?.preferenze.audioguida === 'express' ? 'express' : 'classica'
  const pagato = luogo ? lista.find((p) => p.slug === luogo.slug) : undefined
  if (!luogo) {
    return (
      <Pagina>
        <TitoloGradiente className="text-5xl">Luogo non trovato</TitoloGradiente>
        <p className="mt-4 text-white/70">Forse il link è vecchio o sbagliato.</p>
        <Link to="/luoghi/ny" className={`${pulsante} mt-8 bg-white text-notte`} aria-label="Torna ai luoghi">
          <ArrowLeft size={18} aria-hidden /> Torna ai luoghi
        </Link>
      </Pagina>
    )
  }

  return (
    <main className="min-h-dvh bg-notte pb-16">
      <div className="relative">
        <Galleria foto={luogo.foto} />
        <Link
          to={`/luoghi/${luogo.paese}`}
          aria-label="Torna ai luoghi"
          className="fixed left-4 top-[calc(env(safe-area-inset-top)+0.5rem)] z-40 grid size-11 place-items-center rounded-full bg-notte/70 text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md"
        >
          <ArrowLeft aria-hidden />
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative -mt-16 px-6"
      >
        <Etichette lista={luogo.etichette} className="mb-3" />
        {pagato && (
          <Link to="/prenotazioni" className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-turchese px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-notte">
            <CircleCheck size={14} aria-hidden /> Già pagato · {pagato.data.split('-').reverse().slice(0, 2).join('/')}{pagato.dati.ora && ` ore ${pagato.dati.ora}`}
          </Link>
        )}
        <TitoloGradiente className="text-5xl break-words">{luogo.nome}</TitoloGradiente>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-white/80">
          <span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-fucsia" aria-hidden /> {luogo.zona}</span>
          <span className="inline-flex items-center gap-1.5"><Clock size={15} className="text-fucsia" aria-hidden /> {luogo.durata}</span>
          <span className="inline-flex items-center gap-1.5"><Wallet size={15} className="text-fucsia" aria-hidden /> {luogo.costo}</span>
          {luogo.daCancun && (
            <span className="inline-flex items-center gap-1.5"><Car size={15} className="text-fucsia" aria-hidden /> da Cancún {luogo.daCancun}</span>
          )}
        </p>
        {luogo.fuso && <OraLocale fuso={luogo.fuso} />}

        <p className="mt-6 text-lg leading-relaxed">{luogo.descrizione}</p>
        <div className="mt-5 flex gap-3 rounded-2xl bg-superficie p-4 ring-1 ring-turchese/30">
          <Lightbulb className="mt-0.5 shrink-0 text-turchese" aria-hidden />
          <p className="text-[15px] leading-relaxed"><strong className="text-turchese">Lo sapevi? </strong>{luogo.curiosita}</p>
        </div>

        <TimbraPassaporto luogo={luogo} />
        <AudioguidaScheda slug={luogo.slug} preferita={preferita} />
        <Quiz slug={luogo.slug} />
        <SfidaFoto slug={luogo.slug} />
        <div className="mt-8"><LatoAurora testo={luogo.aurora} /></div>

        {luogo.consigli.length > 0 && (
          <Sezione titolo="Consigli" icona={<CircleCheck size={15} aria-hidden />}>
            <ul className="flex flex-col gap-3">
              {luogo.consigli.map((c) => <li key={c} className="leading-relaxed text-white/90">{c}</li>)}
            </ul>
          </Sezione>
        )}
        {luogo.daSapere.length > 0 && (
          <Sezione titolo="Da sapere" icona={<ScrollText size={15} aria-hidden />}>
            <ul className="flex flex-col gap-3">
              {luogo.daSapere.map((c) => <li key={c} className="leading-relaxed text-white/90">{c}</li>)}
            </ul>
          </Sezione>
        )}

        <Sezione titolo="Orari e biglietti" icona={<Ticket size={15} aria-hidden />}>
          {luogo.orari && <p className="text-white/90">{luogo.orari}</p>}
          {luogo.biglietti && (
            <>
              <p className="mt-2 font-semibold">{luogo.biglietti.prezzo}</p>
              {luogo.biglietti.note && <p className="mt-1 text-sm text-white/70">{luogo.biglietti.note}</p>}
            </>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={linkMappa(luogo)} target="_blank" rel="noreferrer" className={`${pulsante} bg-white text-notte`}>
              <MapPinned size={18} aria-hidden /> Apri in Google Maps
            </a>
            {luogo.biglietti?.link && (
              <a href={luogo.biglietti.link} target="_blank" rel="noreferrer" className={`${pulsante} bg-fucsia text-notte`}>
                <Ticket size={18} aria-hidden /> Biglietti
              </a>
            )}
          </div>
        </Sezione>

        {luogo.video.length > 0 && (
          <section className="mt-10">
            <h2 className="font-titolo text-3xl uppercase tracking-wide text-arancio">Video</h2>
            <div className="mt-4 flex flex-col gap-4">
              {luogo.video.map((v) => <VideoYoutube key={v.id} video={v} />)}
            </div>
          </section>
        )}

        <p className="mt-10 flex gap-2 text-xs text-white/50">
          <Info size={14} className="shrink-0" aria-hidden /> Dati indicativi, da verificare per agosto 2027.
        </p>
      </motion.div>
    </main>
  )
}
