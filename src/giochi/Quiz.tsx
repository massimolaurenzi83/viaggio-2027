import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, HelpCircle, X } from 'lucide-react'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { usePartecipanteOpzionale } from '../lib/SessioneContext'
import { giochiPer } from './contenuti'
import { PUNTI } from './regole'
import { avvisaRete } from '../lib/avvisoRete'

/** Tre domande sul luogo (da fare dopo l'audioguida), una alla volta; conta la prima risposta. */
export default function Quiz({ slug }: { slug: string }) {
  const g = giochiPer(slug)
  const api = useApiGiochi()
  const { stato, ricarica } = useGiochi()
  const io = usePartecipanteOpzionale()
  const [n, setN] = useState<number | null>(null)
  const [scelte, setScelte] = useState<Record<number, number>>({})
  if (!g?.quiz.length || !io) return null
  const giaFatte = stato.risposte.filter((r) => r.partecipante === io.id && r.slug === slug)
  const finito = n === null && giaFatte.length >= g.quiz.length
  const giuste = n === null ? giaFatte.filter((r) => r.giusta).length : g.quiz.filter((d, i) => scelte[i] === d.giusta).length

  function rispondi(i: number) {
    if (n === null || scelte[n] !== undefined) return
    setScelte({ ...scelte, [n]: i })
    const domanda = n
    void api.rispondiQuiz(slug, domanda, i === g!.quiz[domanda].giusta).catch(() => {
      // Non salvata: la si toglie così si può ridare quando torna la rete.
      setScelte((s) => { const { [domanda]: _, ...resto } = s; return resto })
      avvisaRete()
    })
  }

  const risultato = (
    <p className="mt-3 text-center"><span className="font-titolo text-4xl text-arancio">{giuste} su {g.quiz.length}</span>
      <span className="block text-xs text-white/55">{giuste * PUNTI.quiz} punti</span></p>
  )

  return (
    <section aria-label="Quiz" className="mt-8 rounded-3xl bg-superficie p-5 ring-1 ring-white/10">
      <h2 className="flex items-center gap-2 font-titolo text-2xl uppercase text-turchese"><HelpCircle size={22} aria-hidden /> Quiz</h2>
      {finito ? risultato : n === null ? (
        <button type="button" onClick={() => setN(0)} className="mt-3 w-full rounded-full bg-white py-3 font-bold text-notte">Fai il quiz</button>
      ) : n >= g.quiz.length ? risultato : (
        <AnimatePresence mode="wait">
          <motion.div key={n} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <p className="mt-3 text-xs text-white/50">Domanda {n + 1} di {g.quiz.length}</p>
            <p className="mt-1 text-lg font-bold">{g.quiz[n].domanda}</p>
            <div className="mt-3 grid gap-2">
              {g.quiz[n].risposte.map((r, i) => {
                const scelta = scelte[n]
                const stile = scelta === undefined ? 'ring-white/15'
                  : i === g.quiz[n].giusta ? 'bg-turchese/20 ring-turchese' : i === scelta ? 'bg-fucsia/20 ring-fucsia' : 'opacity-50 ring-white/10'
                return (
                  <button key={i} type="button" onClick={() => rispondi(i)} disabled={scelta !== undefined}
                    className={`flex items-center justify-between rounded-2xl p-3 text-left ring-1 ${stile}`}>
                    {r}
                    {scelta !== undefined && i === g.quiz[n].giusta && <Check size={18} aria-hidden />}
                    {scelta === i && i !== g.quiz[n].giusta && <X size={18} aria-hidden />}
                  </button>
                )
              })}
            </div>
            {scelte[n] !== undefined && (
              <>
                <p className="mt-3 text-sm"><b className={scelte[n] === g.quiz[n].giusta ? 'text-turchese' : 'text-fucsia'}>
                  {scelte[n] === g.quiz[n].giusta ? `Giusto! +${PUNTI.quiz}` : 'Quasi…'}</b> {g.quiz[n].spiega}</p>
                <button type="button" onClick={() => { const dopo = n + 1; setN(dopo); if (dopo >= g.quiz.length) void ricarica() }}
                  className="mt-3 w-full rounded-full bg-white py-2.5 font-bold text-notte">
                  {n + 1 < g.quiz.length ? 'Avanti' : 'Vedi il risultato'}
                </button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </section>
  )
}
