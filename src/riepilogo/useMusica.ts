// Musica di un filmato a scene (trailer, "Il nostro viaggio"): un brano per paese con dissolvenza, tasto per toglierla.
// L'iPhone fa partire l'audio solo dopo un tocco completo (dito alzato = click): `avvia` va chiamata da un onClick.
import { useEffect, useRef, useState } from 'react'
import { avviaBrani, type Musica } from './musica'

export const CHIAVE_MUSICA = 'viaggio-2027:musica'
type FinestraAudio = Window & { webkitAudioContext?: typeof AudioContext }

export type OpzioniMusica = {
  ordine: 'ny-mx' | 'mx-ny'
  /** Millisecondi dall'inizio in cui cambia brano. */
  cambio: number
  totale: number
  /** Punto del filmato (ms) in cui si trova adesso: la musica lo segue quando si va avanti o indietro. */
  posizione: number
}

export function useMusica({ ordine, cambio, totale, posizione }: OpzioniMusica) {
  const [muto, setMuto] = useState(() => { try { return localStorage.getItem(CHIAVE_MUSICA) === 'no' } catch { return false } })
  const [suona, setSuona] = useState(false)
  const stato = useRef<{ ctx: AudioContext | null; musica: Musica | null; avvio: boolean }>({ ctx: null, musica: null, avvio: false })
  const qui = useRef(posizione)
  qui.current = posizione

  /** Il contesto audio, creato o ripreso dentro il tocco. Null se il telefono non ha Web Audio. */
  function contesto(): AudioContext | null {
    const C = window.AudioContext ?? (window as FinestraAudio).webkitAudioContext
    if (!C) return null
    // Su iPhone l'audio Web Audio tace col silenzioso: come musica da riprodurre, suona comunque (Safari 16.4+).
    const sessione = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (sessione) sessione.type = 'playback'
    stato.current.ctx ??= new C()
    void stato.current.ctx.resume?.()
    return stato.current.ctx
  }

  function avvia() {
    const s = stato.current
    if (s.musica || s.avvio) return
    const ctx = contesto()
    if (!ctx) return
    s.avvio = true
    avviaBrani(ctx, ordine, cambio, totale, qui.current, ctx.destination)
      .then((m) => { s.musica = m; m.sposta(qui.current); setSuona(true) }, () => {})
      .finally(() => { s.avvio = false })
  }

  function ferma() { stato.current.musica?.ferma(); stato.current.musica = null; setSuona(false) }

  function cambiaMuto() {
    const togli = suona || !!stato.current.musica
    try { localStorage.setItem(CHIAVE_MUSICA, togli ? 'no' : 'si') } catch { /* niente */ }
    setMuto(togli)
    if (togli) ferma(); else avvia()
  }

  useEffect(() => { stato.current.musica?.sposta(posizione) }, [posizione])
  useEffect(() => () => { const s = stato.current; s.musica?.ferma(); void s.ctx?.close?.() }, [])

  return { muto, suona, avvia, ferma, cambiaMuto, contesto }
}
