import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Volume2 } from 'lucide-react'

type Riconoscimento = {
  lang: string; interimResults: boolean; continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null; onerror: (() => void) | null
  start(): void; stop(): void
}
type FinestraConVoce = Window & { SpeechRecognition?: new () => Riconoscimento; webkitSpeechRecognition?: new () => Riconoscimento }

const costruttoreRiconoscimento = () => {
  if (typeof window === 'undefined') return undefined
  const w = window as FinestraConVoce
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** "Ascolta": legge il testo con la voce italiana del telefono. Non compare se il browser non sa parlare. */
export function Ascolta({ testo }: { testo: string }) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const parla = () => {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(testo)
    u.lang = 'it-IT'
    const voce = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith('it'))
    if (voce) u.voice = voce
    window.speechSynthesis.speak(u)
  }
  return (
    <button type="button" onClick={parla} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ring-white/20">
      <Volume2 size={16} aria-hidden /> Ascolta
    </button>
  )
}

/** Microfono: detta la risposta (Web Speech). Se il browser non lo permette il pulsante non c'è: si scrive. */
export function Microfono({ onTesto }: { onTesto(testo: string): void }) {
  const Costruttore = costruttoreRiconoscimento()
  const [ascolto, setAscolto] = useState(false)
  const r = useRef<Riconoscimento | null>(null)
  useEffect(() => () => r.current?.stop(), [])
  if (!Costruttore) return null
  const avvia = () => {
    if (ascolto) { r.current?.stop(); return }
    const ric = new Costruttore()
    ric.lang = 'it-IT'; ric.interimResults = false; ric.continuous = false
    ric.onresult = (e) => { const t = e.results[0]?.[0]?.transcript; if (t) onTesto(t) }
    ric.onend = () => setAscolto(false)
    ric.onerror = () => setAscolto(false)
    r.current = ric
    setAscolto(true)
    ric.start()
  }
  return (
    <button type="button" onClick={avvia} aria-pressed={ascolto} aria-label={ascolto ? 'Smetti di dettare' : 'Detta la risposta'}
      className={`grid size-12 shrink-0 place-items-center rounded-full ring-1 transition ${ascolto ? 'animate-pulse bg-fucsia text-notte ring-fucsia' : 'ring-white/20'}`}>
      {ascolto ? <MicOff size={20} aria-hidden /> : <Mic size={20} aria-hidden />}
    </button>
  )
}
