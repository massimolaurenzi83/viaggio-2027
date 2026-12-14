import { Link } from 'react-router'
import { Lightbulb } from 'lucide-react'
import { LUOGHI } from '../contenuti/catalogo'
import { urlFoto } from '../lib/luogo'

const giorno = (d: string) => Math.floor(Date.parse(`${d}T12:00:00Z`) / 86400000)

/** Una curiosità al giorno presa dalle schede dei luoghi (sempre la stessa per una data). */
export function curiositaDelGiorno(oggi: string) {
  const l = LUOGHI[((giorno(oggi) * 13) % LUOGHI.length + LUOGHI.length) % LUOGHI.length]
  return { slug: l.slug, nome: l.nome, testo: l.curiosita, foto: l.foto[0]?.file }
}

/** In home: la curiosità del giorno con la foto del luogo come sfondo; apre la scheda. */
export default function CuriositaDelGiorno({ oggi = new Date().toLocaleDateString('sv') }: { oggi?: string }) {
  if (!LUOGHI.length) return null
  const c = curiositaDelGiorno(oggi)
  return (
    <Link to={`/luogo/${c.slug}`} className="relative mt-4 block overflow-hidden rounded-3xl ring-1 ring-white/10">
      {c.foto && <img src={urlFoto(c.foto, true)} alt="" className="absolute inset-0 size-full object-cover opacity-40" />}
      <span className="relative block bg-gradient-to-t from-notte via-notte/80 to-notte/30 p-5">
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-arancio"><Lightbulb size={14} aria-hidden /> Curiosità del giorno</span>
        <span className="mt-2 block font-titolo text-2xl uppercase leading-none">{c.nome}</span>
        <span className="mt-1 block text-sm text-white/85">{c.testo}</span>
      </span>
    </Link>
  )
}
