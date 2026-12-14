import { Link } from 'react-router'
import { ArrowLeft, Crown, Grid3x3 } from 'lucide-react'
import { motion } from 'framer-motion'
import { useGiochi } from '../lib/ApiGiochiContext'
import { useSessione } from '../lib/SessioneContext'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'

const VOCI = [
  ['timbri', 'timbri'], ['quiz', 'quiz'], ['sfide', 'sfide'], ['parole', 'parole'], ['bingo', 'bingo'],
] as const

/** Classifica unica dei giochi: timbri, quiz, sfide fotografiche, parole del giorno e bingo. */
export default function Punti() {
  const io = useSessione().partecipante
  const { stato, pronto, errore } = useGiochi()
  const lista = stato.punteggi
  const vincitoreBingo = lista.filter((p) => p.primaLinea).sort((a, b) => a.primaLinea!.localeCompare(b.primaLinea!))[0]

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Punti</TitoloGradiente>
      <p className="mt-2 text-sm text-white/60">Timbro 10 · risposta giusta 5 · foto della sfida 15 (+2 per cuore) · parola usata 10 · linea di bingo 50</p>
      {errore && <p role="alert" className="mt-4 text-sm text-fucsia">Classifica non disponibile: controlla la rete.</p>}
      {pronto && (
        <ol aria-label="Classifica dei giochi" className="mt-6 space-y-3">
          {lista.map((p, i) => (
            <motion.li key={p.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
              className={`rounded-3xl bg-superficie p-4 ring-1 ${p.id === io?.id ? 'ring-fucsia/60' : 'ring-white/10'}`}>
              <div className="flex items-center gap-3">
                <span className="w-6 text-center font-titolo text-2xl text-white/50">{i + 1}</span>
                <span className="size-3 rounded-full" style={{ background: p.colore }} aria-hidden />
                <span className="flex-1 font-bold">{p.nome}{i === 0 && p.totale > 0 && <Crown size={16} className="ml-1 inline text-arancio" aria-label="primo" />}</span>
                <span className="font-titolo text-3xl">{p.totale}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 pl-9 text-xs text-white/60">
                {VOCI.filter(([k]) => p[k] > 0).map(([k, nome]) => <span key={k} className="rounded-full bg-notte/60 px-2 py-0.5">{nome} {p[k]}</span>)}
                {vincitoreBingo?.id === p.id && <span className="flex items-center gap-1 rounded-full bg-arancio/20 px-2 py-0.5 text-arancio"><Grid3x3 size={12} aria-hidden /> prima linea di bingo</span>}
              </div>
            </motion.li>
          ))}
        </ol>
      )}
    </Pagina>
  )
}
