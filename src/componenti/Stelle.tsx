import { motion } from 'framer-motion'
import { Star } from 'lucide-react'

/** Foglio dal basso per scegliere da 1 a 5 stelle dopo "Mi piace". */
export default function Stelle({ nome, onScegli, onAnnulla }: { nome: string; onScegli(n: 1 | 2 | 3 | 4 | 5): void; onAnnulla(): void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-notte/70 backdrop-blur-sm" onClick={onAnnulla}>
      <motion.div
        role="dialog"
        aria-label={`Quanto ti piace ${nome}?`}
        initial={{ y: 200 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-[2rem] bg-superficie px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 ring-1 ring-white/10"
      >
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-arancio">Quanto ti piace?</p>
        <p className="mt-1 text-center font-titolo text-2xl uppercase">{nome}</p>
        <div className="mt-5 flex justify-center gap-2">
          {([1, 2, 3, 4, 5] as const).map((n, i) => (
            <motion.button
              key={n}
              type="button"
              aria-label={n === 1 ? '1 stella' : `${n} stelle`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.05 * i, type: 'spring', stiffness: 400, damping: 15 }}
              whileTap={{ scale: 1.3 }}
              onClick={() => onScegli(n)}
              className="grid size-14 place-items-center rounded-2xl bg-notte text-arancio ring-1 ring-arancio/40"
            >
              <span className="flex flex-col items-center">
                <Star className="fill-current" size={22} aria-hidden />
                <span className="text-xs font-bold">{n}</span>
              </span>
            </motion.button>
          ))}
        </div>
        <button type="button" onClick={onAnnulla} className="mt-5 w-full text-center text-sm text-white/60">Annulla</button>
      </motion.div>
    </div>
  )
}
