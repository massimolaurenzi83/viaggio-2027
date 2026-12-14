import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell } from 'lucide-react'
import type { Attivita } from '../lib/itinerario'

/** Avviso discreto in basso quando un altro modifica l'itinerario ("Vanessa ha spostato Coney Island a lunedì sera"). */
export default function AvvisoAttivita({ novita, mio }: { novita: Attivita | null; mio?: string }) {
  const [mostra, setMostra] = useState<Attivita | null>(null)
  useEffect(() => {
    if (!novita || novita.chi === mio) return
    setMostra(novita)
    const t = setTimeout(() => setMostra(null), 5000)
    return () => clearTimeout(t)
  }, [novita, mio])
  return (
    <AnimatePresence>
      {mostra && (
        <motion.p key={mostra.id} role="status" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
          className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-notte shadow-2xl">
          <Bell size={18} className="shrink-0 text-fucsia" aria-hidden /> {mostra.testo}
        </motion.p>
      )}
    </AnimatePresence>
  )
}
