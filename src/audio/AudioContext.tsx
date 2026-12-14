import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { luogoPerSlug } from '../contenuti/catalogo'
import { urlFoto } from '../lib/luogo'
import { audioguidaPer, urlAudio, type Versione } from './audioguide'
import { segnalaAscolto } from '../push/push'

export type Brano = { slug: string; versione: Versione; titolo: string; testo: string; foto?: string }
export type StatoAudio = {
  brano: Brano | null
  suona: boolean
  tempo: number
  durata: number
  velocita: number
  /** 'mp3' = file preparato; 'voce' = lettura del telefono (riserva quando il file manca). */
  modo: 'mp3' | 'voce'
  errore: string | null
  avvia(slug: string, versione: Versione): void
  pausaRiprendi(): void
  cerca(secondi: number): void
  impostaVelocita(v: number): void
  chiudi(): void
}

const Contesto = createContext<StatoAudio | null>(null)

/** Un solo lettore per tutta l'app: l'audioguida continua cambiando pagina e si comanda anche dal blocco schermo. */
export function AudioProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [brano, setBrano] = useState<Brano | null>(null)
  const [suona, setSuona] = useState(false)
  const [tempo, setTempo] = useState(0)
  const [durata, setDurata] = useState(0)
  const [velocita, setVelocita] = useState(1)
  const [modo, setModo] = useState<'mp3' | 'voce'>('mp3')
  const [errore, setErrore] = useState<string | null>(null)
  const branoRef = useRef<Brano | null>(null)
  branoRef.current = brano

  const elemento = useCallback(() => {
    if (!audio.current) {
      const a = new Audio()
      a.preload = 'metadata'
      a.addEventListener('timeupdate', () => setTempo(a.currentTime))
      a.addEventListener('loadedmetadata', () => setDurata(a.duration || 0))
      a.addEventListener('play', () => { setSuona(true); segnalaAscolto(Math.min(30, ((a.duration || 300) - a.currentTime) / 60 + 1)) })
      a.addEventListener('pause', () => setSuona(false))
      a.addEventListener('ended', () => { setSuona(false); setTempo(a.duration || 0) })
      a.addEventListener('error', () => leggiConLaVoce())
      audio.current = a
    }
    return audio.current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function leggiConLaVoce() {
    const b = branoRef.current
    if (!b) return
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSuona(false)
      setErrore('Audio non disponibile: serve la rete, o scaricate le audioguide prima di partire.')
      return
    }
    setModo('voce'); setErrore(null)
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(b.testo)
    u.lang = 'it-IT'
    u.rate = velocita
    u.onend = () => setSuona(false)
    window.speechSynthesis.speak(u)
    setSuona(true)
  }

  const avvia = useCallback((slug: string, versione: Versione) => {
    const ag = audioguidaPer(slug)
    const l = luogoPerSlug(slug)
    if (!ag) return
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    const nuovo: Brano = { slug, versione, titolo: l?.nome ?? slug, testo: ag[versione].testo, foto: l?.foto[0]?.file }
    branoRef.current = nuovo
    setBrano(nuovo); setModo('mp3'); setErrore(null); setTempo(0); setDurata(0)
    const a = elemento()
    a.src = urlAudio(slug, versione)
    a.playbackRate = velocita
    void a.play()?.catch(() => {})
    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: nuovo.titolo, artist: versione === 'classica' ? 'Audioguida classica' : 'Audioguida express', album: 'NYC × Mexico 2027',
        artwork: nuovo.foto ? [{ src: urlFoto(nuovo.foto, true), sizes: '480x480', type: 'image/webp' }] : [],
      })
      navigator.mediaSession.setActionHandler('play', () => void audio.current?.play())
      navigator.mediaSession.setActionHandler('pause', () => audio.current?.pause())
      navigator.mediaSession.setActionHandler('seekbackward', () => { if (audio.current) audio.current.currentTime -= 15 })
      navigator.mediaSession.setActionHandler('seekforward', () => { if (audio.current) audio.current.currentTime += 15 })
    }
  }, [elemento, velocita])

  const pausaRiprendi = useCallback(() => {
    if (modo === 'voce') {
      const s = window.speechSynthesis
      if (s.paused) { s.resume(); setSuona(true) } else { s.pause(); setSuona(false) }
      return
    }
    const a = audio.current
    if (!a) return
    if (a.paused) void a.play()?.catch(() => {}); else a.pause()
  }, [modo])

  const cerca = useCallback((s: number) => { if (audio.current) audio.current.currentTime = Math.max(0, s) }, [])
  const impostaVelocita = useCallback((v: number) => { setVelocita(v); if (audio.current) audio.current.playbackRate = v }, [])
  const chiudi = useCallback(() => {
    audio.current?.pause()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    setBrano(null); setSuona(false)
  }, [])

  useEffect(() => () => { audio.current?.pause() }, [])

  return (
    <Contesto.Provider value={{ brano, suona, tempo, durata, velocita, modo, errore, avvia, pausaRiprendi, cerca, impostaVelocita, chiudi }}>
      {children}
    </Contesto.Provider>
  )
}

export function useAudio(): StatoAudio {
  const s = useContext(Contesto)
  if (!s) throw new Error('useAudio va usato dentro AudioProvider')
  return s
}
