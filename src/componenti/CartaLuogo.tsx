import { Link } from 'react-router'
import { Clock, MapPin, Wallet } from 'lucide-react'
import type { Luogo } from '../contenuti/tipi'
import { urlFoto } from '../lib/luogo'
import Etichette from './Etichette'

/** Carta di un luogo: foto a tutto riquadro, nome in Anton, zona · durata · costo, etichette. La riusa il voto a swipe. */
export default function CartaLuogo({ luogo, className = '' }: { luogo: Luogo; className?: string }) {
  const foto = luogo.foto[0]
  return (
    <Link
      to={`/luogo/${luogo.slug}`}
      className={`group relative block h-64 overflow-hidden rounded-3xl bg-superficie ring-1 ring-white/10 transition active:scale-[0.98] ${className}`}
    >
      {foto && (
        <img
          src={urlFoto(foto.file, true)}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-notte via-notte/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4">
        <Etichette lista={luogo.etichette} className="mb-2" />
        <h3 className="font-titolo text-3xl uppercase leading-none tracking-wide break-words">{luogo.nome}</h3>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/75">
          <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden /> {luogo.zona}</span>
          <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {luogo.durata}</span>
          <span className="inline-flex items-center gap-1"><Wallet size={13} aria-hidden /> {luogo.costo}</span>
        </p>
      </div>
    </Link>
  )
}
