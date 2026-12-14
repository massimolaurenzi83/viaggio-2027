import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import caselleBingo from '../contenuti/bingo.json'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { useSessione } from '../lib/SessioneContext'
import { linee, mescolaCartella, PUNTI } from '../giochi/regole'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'
import { avvisaRete } from '../lib/avvisoRete'

/** Bingo di viaggio: una cartella a testa per tutto il viaggio; vince chi chiude per primo una linea. */
export default function Bingo() {
  const io = useSessione().partecipante
  const api = useApiGiochi()
  const { stato, ricarica } = useGiochi()
  const [cartella, setCartella] = useState<string[] | null>(null)
  const [locali, setLocali] = useState<Record<number, boolean>>({})
  const [festa, setFesta] = useState(false)
  const linee0 = useRef<number | null>(null)
  const chiesta = useRef(false)

  useEffect(() => {
    if (!io || chiesta.current) return
    chiesta.current = true
    void api.cartellaBingo(mescolaCartella(caselleBingo as string[], io.id)).then(setCartella).catch(() => { chiesta.current = false })
  }, [api, io])

  const segnate = new Set(stato.segni.filter((s) => s.partecipante === io?.id).map((s) => s.casella))
  for (const [k, v] of Object.entries(locali)) { if (v) segnate.add(Number(k)); else segnate.delete(Number(k)) }
  const fatte = linee([...segnate])
  const inLinea = new Set(fatte.flat())

  useEffect(() => {
    if (linee0.current !== null && fatte.length > linee0.current) { setFesta(true); setTimeout(() => setFesta(false), 2600) }
    linee0.current = fatte.length
  }, [fatte.length])

  function segna(i: number) {
    const v = !segnate.has(i)
    setLocali({ ...locali, [i]: v })
    void api.segnaBingo(i, v).then(ricarica).catch(() => { setLocali((l) => ({ ...l, [i]: !v })); avvisaRete() })
  }

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Bingo</TitoloGradiente>
      <p className="mt-2 text-sm text-white/60">Quando vedi una di queste cose, toccala. Ogni linea (riga, colonna o diagonale) vale {PUNTI.linea} punti: vince chi la chiude per primo.</p>
      {cartella && (
        <div role="group" aria-label="La mia cartella" className="mt-6 grid grid-cols-5 gap-1.5">
          {cartella.map((c, i) => {
            const s = segnate.has(i)
            return (
              <motion.label key={i} whileTap={{ scale: 0.92 }}
                className={`relative flex aspect-square cursor-pointer items-center justify-center rounded-xl p-1 text-center text-[9px] font-semibold leading-tight ring-1 transition-colors break-words hyphens-auto overflow-hidden [overflow-wrap:anywhere]
                  ${inLinea.has(i) ? 'bg-gradient-to-br from-fucsia to-arancio text-notte ring-arancio' : s ? 'bg-turchese/30 ring-turchese' : 'bg-superficie ring-white/10'}`}>
                <input type="checkbox" className="sr-only" checked={s} onChange={() => segna(i)} aria-label={c} />
                {c}
                {s && <span aria-hidden className="absolute right-1 top-0.5 text-xs">✓</span>}
              </motion.label>
            )
          })}
        </div>
      )}
      <p className="mt-4 text-center text-sm text-white/60">{fatte.length} {fatte.length === 1 ? 'linea' : 'linee'} · {fatte.length * PUNTI.linea} punti</p>
      <AnimatePresence>
        {festa && (
          <motion.div role="status" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.4, opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
            <p className="gradiente-tramonto font-titolo text-8xl uppercase drop-shadow-2xl">BINGO!</p>
          </motion.div>
        )}
      </AnimatePresence>
    </Pagina>
  )
}
