import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Headphones, Pause, Play, RotateCcw, RotateCw, X } from 'lucide-react'
import { urlFoto } from '../lib/luogo'
import { useAudio } from './AudioContext'
import { audioguidaPer, frasi, fraseCorrente, minuti, type Versione } from './audioguide'

const VELOCITA = [0.75, 1, 1.25, 1.5]

/** Pulsanti dell'audioguida nella scheda del luogo: Classica ed Express. */
export function AudioguidaScheda({ slug, preferita = 'classica' }: { slug: string; preferita?: Versione }) {
  const { avvia, brano, suona, pausaRiprendi } = useAudio()
  const ag = audioguidaPer(slug)
  if (!ag) return null
  const versioni: { v: Versione; nome: string; sotto: string }[] = [
    { v: 'classica', nome: 'Classica', sotto: 'storia, curiosità, cosa guardare · 3–5 min' },
    { v: 'express', nome: 'Express', sotto: 'aneddoti curiosi · 90 secondi' },
  ]
  if (preferita === 'express') versioni.reverse()
  return (
    <section aria-label="Audioguida" className="mt-8 rounded-3xl bg-gradient-to-br from-fucsia/20 via-superficie to-turchese/15 p-5 ring-1 ring-white/10">
      <h2 className="flex items-center gap-2 font-titolo text-2xl uppercase"><Headphones size={22} className="text-fucsia" aria-hidden /> Audioguida</h2>
      <div className="mt-4 flex flex-col gap-2">
        {versioni.map(({ v, nome, sotto }) => {
          const attiva = brano?.slug === slug && brano.versione === v
          return (
            <button key={v} type="button" onClick={() => (attiva ? pausaRiprendi() : avvia(slug, v))}
              aria-label={`${attiva && suona ? 'Pausa' : 'Ascolta'} l'audioguida ${nome}`}
              className="flex items-center gap-3 rounded-2xl bg-notte/60 p-3 text-left ring-1 ring-white/10">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-notte">
                {attiva && suona ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden className="translate-x-0.5" />}
              </span>
              <span><span className="block font-bold">{nome}</span><span className="text-xs text-white/60">{sotto}</span></span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** Mini-lettore fisso in basso (sempre visibile mentre c'è un'audioguida) che si apre a tutto schermo con la trascrizione. */
export function MiniLettore() {
  const { brano, suona, tempo, durata, velocita, modo, errore, pausaRiprendi, cerca, impostaVelocita, chiudi } = useAudio()
  const [aperto, setAperto] = useState(false)
  const lista = brano ? frasi(brano.testo) : []
  const corrente = fraseCorrente(lista, tempo, durata)
  const frase = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (aperto) frase.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }) }, [corrente, aperto])
  if (!brano) return null
  const percento = durata ? (tempo / durata) * 100 : 0
  const PausaGioca = suona ? Pause : Play

  return (
    <>
      <AnimatePresence>
        {!aperto && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} role="region" aria-label="Lettore audioguida"
            className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md overflow-hidden rounded-2xl bg-superficie/95 shadow-2xl ring-1 ring-white/15 backdrop-blur">
            <div className="h-1 bg-white/10"><div className="h-full bg-gradient-to-r from-fucsia to-arancio" style={{ width: `${percento}%` }} /></div>
            <div className="flex items-center gap-3 p-2.5">
              <button type="button" onClick={() => setAperto(true)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Apri il lettore">
                {brano.foto ? <img src={urlFoto(brano.foto, true)} alt="" className="size-11 rounded-xl object-cover" /> : <Headphones className="m-2" />}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{brano.titolo}</span>
                  <span className="text-xs text-white/55">{brano.versione === 'classica' ? 'Classica' : 'Express'}{modo === 'voce' && ' · voce del telefono'}</span>
                </span>
              </button>
              <button type="button" onClick={pausaRiprendi} aria-label={suona ? 'Pausa' : 'Riprendi'} className="grid size-10 place-items-center rounded-full bg-white text-notte">
                <PausaGioca size={18} aria-hidden />
              </button>
              <button type="button" onClick={chiudi} aria-label="Chiudi l'audioguida" className="grid size-8 place-items-center text-white/50"><X size={18} /></button>
            </div>
            {errore && <p role="alert" className="px-3 pb-2 text-xs text-fucsia">{errore}</p>}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {aperto && (
          <motion.div role="dialog" aria-label={`Audioguida: ${brano.titolo}`} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 260 }}
            className="fixed inset-0 z-50 flex flex-col bg-notte px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
            <button type="button" onClick={() => setAperto(false)} aria-label="Riduci il lettore" className="self-center p-2 text-white/60"><ChevronDown /></button>
            <div className="mt-2 flex items-center gap-4">
              {brano.foto && <img src={urlFoto(brano.foto, true)} alt="" className="size-20 rounded-2xl object-cover shadow-lg shadow-fucsia/30" />}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-arancio">Audioguida {brano.versione === 'classica' ? 'classica' : 'express'}</p>
                <h2 className="gradiente-tramonto pt-[0.12em] font-titolo text-3xl uppercase leading-none">{brano.titolo}</h2>
              </div>
            </div>
            <div aria-label="Trascrizione" className="mt-6 flex-1 overflow-y-auto rounded-2xl bg-superficie/60 p-4 text-lg leading-relaxed">
              {lista.map((f, i) => (
                <p key={i} ref={i === corrente ? frase : undefined}
                  className={`mb-2 transition-colors ${modo === 'mp3' && i === corrente ? 'text-white' : modo === 'mp3' ? 'text-white/40' : 'text-white/80'}`}>{f}</p>
              ))}
            </div>
            {modo === 'voce' && <p className="mt-3 text-xs text-arancio">Sto leggendo con la voce del telefono: su iPhone si ferma se lo schermo si spegne. Scaricate le audioguide prima di partire.</p>}
            {errore && <p role="alert" className="mt-3 text-sm text-fucsia">{errore}</p>}
            {modo === 'mp3' && (
              <div className="mt-5">
                <input type="range" min={0} max={durata || 0} step={1} value={tempo} onChange={(e) => cerca(Number(e.target.value))}
                  aria-label="Avanzamento" className="w-full accent-fucsia" />
                <div className="flex justify-between text-xs text-white/50"><span>{minuti(tempo)}</span><span>{minuti(durata)}</span></div>
              </div>
            )}
            <div className="mt-4 flex items-center justify-center gap-6">
              {modo === 'mp3' && <button type="button" onClick={() => cerca(tempo - 15)} aria-label="Indietro di 15 secondi" className="p-2"><RotateCcw size={26} /></button>}
              <button type="button" onClick={pausaRiprendi} aria-label={suona ? 'Pausa' : 'Riprendi'}
                className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-fucsia to-arancio text-notte shadow-[0_0_40px_-6px] shadow-fucsia">
                <PausaGioca size={34} aria-hidden />
              </button>
              {modo === 'mp3' && <button type="button" onClick={() => cerca(tempo + 15)} aria-label="Avanti di 15 secondi" className="p-2"><RotateCw size={26} /></button>}
            </div>
            {modo === 'mp3' && (
              <div className="mt-5 flex justify-center gap-2" role="radiogroup" aria-label="Velocità">
                {VELOCITA.map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={velocita === v} onClick={() => impostaVelocita(v)}
                    className={`rounded-full px-3 py-1 text-sm font-bold ring-1 ${velocita === v ? 'bg-white text-notte ring-white' : 'ring-white/20'}`}>{v}×</button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
