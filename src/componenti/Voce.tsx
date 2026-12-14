import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Volume2 } from 'lucide-react'

type Riconoscimento = {
  lang: string; interimResults: boolean; continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null; onerror: ((e: { error?: string }) => void) | null
  start(): void; stop(): void
}
type FinestraConVoce = Window & { SpeechRecognition?: new () => Riconoscimento; webkitSpeechRecognition?: new () => Riconoscimento }

const costruttoreRiconoscimento = () => {
  if (typeof window === 'undefined') return undefined
  const w = window as FinestraConVoce
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** "Ascolta": legge il testo con la voce italiana del telefono. Non compare se il browser non sa parlare. */
/** Legge il testo: se c'è un MP3 preparato (voce madrelingua) usa quello, altrimenti la voce del telefono nella lingua indicata. */
export function Ascolta({ testo, lingua = 'it-IT', mp3, etichetta = 'Ascolta' }: { testo: string; lingua?: string; mp3?: string; etichetta?: string }) {
  const sintesi = typeof window !== 'undefined' && 'speechSynthesis' in window
  if (!sintesi && !mp3) return null
  const voceTelefono = () => {
    if (!sintesi) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(testo)
    u.lang = lingua
    const voce = window.speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(lingua.slice(0, 2)))
    if (voce) u.voice = voce
    window.speechSynthesis.speak(u)
  }
  const parla = () => {
    if (!mp3) return voceTelefono()
    const a = new Audio(mp3)
    a.onerror = voceTelefono
    void a.play()?.catch(voceTelefono)
  }
  return (
    <button type="button" onClick={parla} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 ring-white/20">
      <Volume2 size={16} aria-hidden /> {etichetta}
    </button>
  )
}

/** Microfono: detta la risposta (Web Speech). Se il browser non lo permette il pulsante non c'è: si scrive. */
export function Microfono({ onTesto }: { onTesto(testo: string): void }) {
  const Costruttore = costruttoreRiconoscimento()
  const [ascolto, setAscolto] = useState(false)
  // Dopo un "non permesso" (tipico dell'iPhone con l'app installata) il microfono sparisce per tutta la sessione.
  const [vietata, setVietata] = useState(() => { try { return sessionStorage.getItem('dettatura-vietata') === '1' } catch { return false } })
  const [messaggio, setMessaggio] = useState<string | null>(null)
  const r = useRef<Riconoscimento | null>(null)
  useEffect(() => () => r.current?.stop(), [])
  if (!Costruttore) return null
  if (vietata) return messaggio ? <p role="status" className="text-xs text-white/60">{messaggio}</p> : null
  const avvia = () => {
    if (ascolto) { r.current?.stop(); return }
    const ric = new Costruttore()
    ric.lang = 'it-IT'; ric.interimResults = false; ric.continuous = false
    ric.onresult = (e) => { const t = e.results[0]?.[0]?.transcript; if (t) onTesto(t) }
    ric.onend = () => setAscolto(false)
    ric.onerror = (e) => {
      setAscolto(false)
      if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed' || e?.error === 'audio-capture') {
        try { sessionStorage.setItem('dettatura-vietata', '1') } catch { /* niente */ }
        setMessaggio('Dettatura non disponibile qui: scrivi la risposta.')
        setVietata(true)
      } else setMessaggio(e?.error === 'no-speech' ? 'Non ho sentito niente: riprova, vicino al telefono.' : 'Dettatura non riuscita: riprova o scrivi.')
    }
    r.current = ric
    setMessaggio(null)
    setAscolto(true)
    ric.start()
  }
  return (
    <span className="flex shrink-0 flex-col items-center gap-1">
    <button type="button" onClick={avvia} aria-pressed={ascolto} aria-label={ascolto ? 'Smetti di dettare' : 'Detta la risposta'}
      className={`grid size-12 shrink-0 place-items-center rounded-full ring-1 transition ${ascolto ? 'animate-pulse bg-fucsia text-notte ring-fucsia' : 'ring-white/20'}`}>
      {ascolto ? <MicOff size={20} aria-hidden /> : <Mic size={20} aria-hidden />}
    </button>
    {messaggio && <span role="status" className="max-w-28 text-center text-[11px] text-white/60">{messaggio}</span>}
    </span>
  )
}
