// Musica del filmato "Il nostro viaggio": un brano per paese, con dissolvenza al passaggio dall'uno all'altro.
// Brani di pubblico dominio o con licenza libera (vedi public/audio/musica/CREDITI.md): il sito e il video sono pubblici.
import type { Paese } from '../contenuti/tipi'
import type { Diapositiva } from './diapositive'

export type Brano = { paese: Paese; file: string }
/** Punti (millisecondi, volume 0-1) uniti da rampe lineari. */
export type Curva = [number, number][]

const FILE: Record<Paese, string> = { ny: 'audio/musica/new-york.mp3', mx: 'audio/musica/messico.mp3' }
const ENTRATA = 1000, INCROCIO = 3000, USCITA = 2000

export const brani = (ordine: 'ny-mx' | 'mx-ny'): Brano[] =>
  (ordine === 'ny-mx' ? ['ny', 'mx'] : ['mx', 'ny']).map((p) => ({ paese: p as Paese, file: FILE[p as Paese] }))

/** Quando cambia la musica: all'inizio della prima foto del secondo paese, altrimenti a metà filmato. */
export function momentoCambio(lista: Diapositiva[], ordine: 'ny-mx' | 'mx-ny'): number {
  const secondo = brani(ordine)[1].paese
  let t = 0
  for (const d of lista) {
    if (d.paese === secondo) return t
    t += d.durata
  }
  return t / 2
}

export function curvaVolumi(cambio: number, totale: number): { primo: Curva; secondo: Curva } {
  const da = Math.max(ENTRATA, cambio - INCROCIO / 2), a = Math.max(da + 1, cambio + INCROCIO / 2)
  const fine = Math.max(a + 1, totale - USCITA)
  return {
    primo: [[0, 0], [ENTRATA, 1], [da, 1], [a, 0]],
    secondo: [[0, 0], [da, 0], [a, 1], [fine, 1], [Math.max(fine + 1, totale), 0]],
  }
}

/** Volume della curva all'istante t. */
export function valoreA(c: Curva, t: number): number {
  if (t <= c[0][0]) return c[0][1]
  for (let i = 1; i < c.length; i++) {
    const [t1, v1] = c[i]
    if (t <= t1) { const [t0, v0] = c[i - 1]; return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) }
  }
  return c[c.length - 1][1]
}

type Parametro = Pick<AudioParam, 'cancelScheduledValues' | 'setValueAtTime' | 'linearRampToValueAtTime'>

/** Programma una curva su un volume: `ora` è il clock del contesto audio (s), `da` il punto del filmato (ms). */
export function programma(p: Parametro, c: Curva, ora: number, da: number): void {
  p.cancelScheduledValues(ora)
  p.setValueAtTime(valoreA(c, da), ora)
  for (const [t, v] of c) if (t > da) p.linearRampToValueAtTime(v, ora + (t - da) / 1000)
}

export type Musica = {
  /** Riparte dal punto `da` (ms) del filmato, per esempio dopo un tocco avanti/indietro. */
  sposta(da: number): void
  ferma(): void
}

/**
 * Suona i due brani in loop su `uscita` (altoparlante o registrazione del video), con la curva dei volumi.
 * Il contesto audio va creato dentro il tocco dell'utente (l'iPhone lo richiede).
 */
export async function avviaBrani(ctx: AudioContext, ordine: 'ny-mx' | 'mx-ny', cambio: number, totale: number, da: number, uscita: AudioNode): Promise<Musica> {
  const base = import.meta.env.BASE_URL ?? '/'
  const buffer = await Promise.all(brani(ordine).map(async (b) => {
    const r = await fetch(`${base}${b.file}`)
    if (!r.ok) throw new Error(`brano mancante: ${b.file}`)
    return ctx.decodeAudioData(await r.arrayBuffer())
  }))
  const curve = curvaVolumi(cambio, totale)
  const voci = buffer.map((buf, n) => {
    const g = ctx.createGain(); g.connect(uscita)
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(g)
    return { s, g, curva: n === 0 ? curve.primo : curve.secondo, buf }
  })
  const avvia = (t: number) => {
    const ora = ctx.currentTime
    for (const v of voci) programma(v.g.gain, v.curva, ora, t)
  }
  avvia(da)
  for (const v of voci) v.s.start(0, (da / 1000) % v.buf.duration)
  let fermata = false
  return {
    sposta: (t) => { if (!fermata) avvia(t) },
    ferma: () => {
      if (fermata) return
      fermata = true
      for (const v of voci) { try { v.s.stop() } catch { /* già fermo */ } v.g.disconnect() }
    },
  }
}
