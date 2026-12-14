import { Link } from 'react-router'
import { motion } from 'framer-motion'
import type { Luogo } from '../contenuti/tipi'
import { urlFoto } from '../lib/luogo'

type Props = { a: string; giorno: number; data: string; luoghi: Luogo[]; base?: string; indice: number }

/** Copertina "da locandina" di un giorno: foto della tappa principale, numero enorme, data e titolo della zona. */
export default function CopertinaGiorno({ a, giorno, data, luoghi, base, indice }: Props) {
  const principale = luoghi.find((l) => l.categoria === 'luogo') ?? luoghi[0]
  const zone = [...new Set(luoghi.filter((l) => l.categoria === 'luogo').map((l) => l.zona.replace(/\s*\(.*?\)/g, '').split(/[,–-]/)[0].trim()))].slice(0, 2)
  const foto = principale?.foto[0]
  return (
    <motion.li initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: indice * 0.06, duration: 0.35 }}
      className="w-64 shrink-0 snap-center">
      <Link to={a} aria-label={`Giorno ${giorno}, ${data}`}
        className="relative flex h-96 flex-col justify-end overflow-hidden rounded-[2rem] bg-superficie p-5 ring-1 ring-white/10">
        {foto
          ? <img src={urlFoto(foto.file, true)} alt="" className="absolute inset-0 size-full scale-105 object-cover" />
          : <span className="absolute inset-0 bg-gradient-to-br from-fucsia/40 via-arancio/20 to-turchese/30" />}
        <span className="absolute inset-0 bg-gradient-to-t from-notte via-notte/40 to-transparent" />
        <span className="absolute left-5 top-5 rounded-full bg-notte/60 px-3 py-1 text-xs font-bold uppercase tracking-widest backdrop-blur">{data}</span>
        <span className="relative">
          <span className="block font-titolo text-sm uppercase tracking-[0.3em] text-arancio">Giorno</span>
          <span className="gradiente-tramonto block font-titolo text-8xl leading-[0.9]">{giorno}</span>
          <span className="mt-2 block font-titolo text-2xl uppercase leading-tight">{zone.join(' · ') || principale?.nome || 'Giornata libera'}</span>
          <span className="mt-1 block text-xs text-white/70">
            {luoghi.length === 1 ? '1 tappa' : `${luoghi.length} tappe`}{base && ` · base a ${base}`}
          </span>
        </span>
      </Link>
    </motion.li>
  )
}
