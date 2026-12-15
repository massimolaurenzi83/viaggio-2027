import { useParams } from 'react-router'
import { motion } from 'framer-motion'
import { Clapperboard, ExternalLink, Music } from 'lucide-react'
import { consiglioPerId, linkConsiglio } from '../contenuti/consigli'
import Pagina from '../componenti/Pagina'
import TastoIndietro from '../componenti/TastoIndietro'
import TitoloGradiente from '../componenti/TitoloGradiente'

/** "Il consiglio della settimana": il film o il brano arrivato con la notifica del venerdì. */
export default function Consiglio() {
  const c = consiglioPerId(useParams().id ?? '')
  if (!c) {
    return (
      <Pagina>
        <TastoIndietro to="/">Home</TastoIndietro>
        <TitoloGradiente className="mt-4 text-5xl">Consiglio non trovato</TitoloGradiente>
        <p className="mt-4 text-white/70">Forse il link è vecchio: i consigli nuovi arrivano ogni venerdì.</p>
      </Pagina>
    )
  }
  const film = c.genere === 'film'
  const Icona = film ? Clapperboard : Music
  const link = linkConsiglio(c)
  return (
    <Pagina>
      <TastoIndietro to="/">Home</TastoIndietro>
      <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-arancio">
        Il consiglio della settimana · {film ? 'film' : 'musica'} · {c.paese === 'ny' ? 'New York' : 'Messico'}
      </p>
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-fucsia/30 via-superficie to-turchese/25 p-6 ring-1 ring-fucsia/40"
      >
        <Icona className="absolute -right-4 -top-4 size-28 text-white/10" aria-hidden />
        <h1 className="font-titolo text-4xl uppercase leading-none">{c.titolo}</h1>
        <p className="mt-2 text-sm text-white/70">{c.chi}</p>
        <p className="mt-5 text-lg leading-relaxed">{c.perche}</p>
        <a
          href={link.url}
          target="_blank"
          rel="noreferrer"
          className={`mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 font-extrabold ${film ? 'bg-white text-notte' : 'bg-[#1DB954] text-notte'}`}
        >
          {link.etichetta} <ExternalLink size={16} aria-hidden />
        </a>
      </motion.section>
      <p className="mt-6 text-sm text-white/60">Ogni venerdì alle 18 arriva un consiglio nuovo: a turno un film, una canzone e un luogo del viaggio.</p>
    </Pagina>
  )
}
