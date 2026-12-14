import { useId } from 'react'
import { motion } from 'framer-motion'

const MESI = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC']
const angolo = (testo: string) => ([...testo].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) % 25) - 12

/** Timbro del passaporto: cerchio con il nome del luogo in giro e la data al centro; "nuovo" = arriva sbattuto sulla pagina. */
export default function Timbro({ nome, colore, data, nuovo = false, vicino = false }: { nome: string; colore: string; data?: string; nuovo?: boolean; vicino?: boolean }) {
  const id = useId().replace(/:/g, '')
  const giro = `giro-${id}`
  const testo = nome.toUpperCase().slice(0, 34)
  if (!data) {
    return (
      <div role="img" aria-label={`${nome}: non ancora timbrato`} className="grid aspect-square place-items-center rounded-full border-2 border-dashed border-white/15 p-3 text-center text-[10px] leading-tight text-white/35">
        {nome}
      </div>
    )
  }
  const d = new Date(data)
  return (
    <motion.div role="img" aria-label={`${nome}: timbrato il ${d.getDate()}/${d.getMonth() + 1}`}
      initial={nuovo ? { scale: 2.4, opacity: 0, rotate: angolo(nome) - 25 } : false}
      animate={{ scale: 1, opacity: 1, rotate: angolo(nome) }}
      transition={{ type: 'spring', stiffness: 380, damping: 16, mass: 0.9 }}
      className="relative aspect-square" style={{ color: colore, filter: `drop-shadow(0 0 10px ${colore}55)` }}>
      <svg viewBox="0 0 120 120" className="size-full" aria-hidden>
        <defs><path id={giro} d="M60,60 m-43,0 a43,43 0 1,1 86,0 a43,43 0 1,1 -86,0" /></defs>
        <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="4" />
        <circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
        <text fill="currentColor" fontSize="10" fontWeight="800" letterSpacing="1.5">
          <textPath href={`#${giro}`} startOffset="50%" textAnchor="middle">{testo}</textPath>
        </text>
        <text x="60" y="58" textAnchor="middle" fill="currentColor" fontSize="17" fontWeight="900">{d.getDate()} {MESI[d.getMonth()]}</text>
        <text x="60" y="74" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">{d.getFullYear()}{vicino ? ' ✓' : ''}</text>
      </svg>
      {nuovo && (
        <motion.span aria-hidden className="absolute inset-0 rounded-full border-4" style={{ borderColor: colore }}
          initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ delay: 0.15, duration: 0.6 }} />
      )}
    </motion.div>
  )
}
