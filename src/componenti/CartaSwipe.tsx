import { useRef } from 'react'
import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { Clock, MapPin, Sparkles, Wallet } from 'lucide-react'
import type { Luogo } from '../contenuti/tipi'
import { urlFoto } from '../lib/luogo'
import Etichette from './Etichette'

export type Gesto = 'mi-piace' | 'salto' | 'imperdibile'
const SOGLIA_X = 110
const SOGLIA_Y = 90

/** Carta grande del voto: si trascina a destra (mi piace), a sinistra (salto) o in alto (imperdibile); un tocco apre la scheda. */
export default function CartaSwipe({ luogo, attiva, onGesto, onApri }: {
  luogo: Luogo; attiva: boolean; onGesto(g: Gesto): void; onApri(): void
}) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotazione = useTransform(x, [-220, 220], [-14, 14])
  const piace = useTransform(x, [20, SOGLIA_X], [0, 1])
  const salta = useTransform(x, [-SOGLIA_X, -20], [1, 0])
  const imperdibile = useTransform(y, [-SOGLIA_Y, -20], [1, 0])
  const trascinata = useRef(false)
  const foto = luogo.foto[0]

  function fineTrascinamento(_: unknown, info: PanInfo) {
    const { x: dx, y: dy } = info.offset
    if (dy < -SOGLIA_Y && Math.abs(dy) > Math.abs(dx)) onGesto('imperdibile')
    else if (dx > SOGLIA_X) onGesto('mi-piace')
    else if (dx < -SOGLIA_X) onGesto('salto')
  }

  return (
    <motion.article
      drag={attiva}
      dragSnapToOrigin
      dragElastic={0.9}
      style={{ x, y, rotate: rotazione }}
      onDragStart={() => { trascinata.current = true }}
      onDragEnd={fineTrascinamento}
      onPointerDown={() => { trascinata.current = false }}
      onClick={() => { if (!trascinata.current) onApri() }}
      className="absolute inset-0 cursor-grab touch-none select-none overflow-hidden rounded-[2rem] bg-superficie shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10 active:cursor-grabbing"
    >
      {foto && <img src={urlFoto(foto.file)} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full object-cover" />}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-notte via-notte/30 to-transparent" />

      <motion.span style={{ opacity: piace }} className="pointer-events-none absolute left-5 top-8 -rotate-12 rounded-xl border-4 border-turchese px-3 py-1 font-titolo text-3xl uppercase text-turchese">Mi piace</motion.span>
      <motion.span style={{ opacity: salta }} className="pointer-events-none absolute right-5 top-8 rotate-12 rounded-xl border-4 border-white/80 px-3 py-1 font-titolo text-3xl uppercase text-white/80">Salto</motion.span>
      <motion.span style={{ opacity: imperdibile }} className="pointer-events-none absolute inset-x-0 top-1/3 mx-auto w-fit -rotate-6 rounded-xl border-4 border-fucsia px-4 py-1 font-titolo text-4xl uppercase text-fucsia">Imperdibile</motion.span>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5">
        <Etichette lista={luogo.etichette} className="mb-2" />
        <h2 className="font-titolo text-4xl uppercase leading-none tracking-wide break-words">{luogo.nome}</h2>
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/80">
          <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden /> {luogo.zona}</span>
          <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {luogo.durata}</span>
          <span className="inline-flex items-center gap-1"><Wallet size={13} aria-hidden /> {luogo.costo}</span>
        </p>
        <p className="mt-3 line-clamp-3 rounded-2xl bg-fucsia/15 p-3 text-[13px] leading-snug ring-1 ring-fucsia/30">
          <Sparkles size={13} className="mr-1 inline text-fucsia" aria-hidden />
          <strong className="text-fucsia">Il lato di Aurora: </strong>{luogo.aurora}
        </p>
        <p className="mt-2 text-center text-[11px] uppercase tracking-[0.2em] text-white/40">Tocca per la scheda completa</p>
      </div>
    </motion.article>
  )
}
