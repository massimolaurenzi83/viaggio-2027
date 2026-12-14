// Testi delle audioguide (src/contenuti/audioguide/<slug>.json) e indirizzi degli MP3 generati in anticipo (public/audio).
export type Versione = 'classica' | 'express'
export type Audioguida = { slug: string; classica: { testo: string }; express: { testo: string } }
export type Indice = Record<string, { durata: number; hash: string }>

const file = import.meta.glob<Audioguida>('../contenuti/audioguide/*.json', { eager: true, import: 'default' })
const perSlug = new Map(Object.values(file).map((a) => [a.slug, a]))

export const audioguidaPer = (slug: string): Audioguida | undefined => perSlug.get(slug)
export const urlAudio = (slug: string, v: Versione) => `${import.meta.env.BASE_URL}audio/${slug}-${v}.mp3`

/** Frasi del testo, per la trascrizione con la frase corrente evidenziata. */
export function frasi(testo: string): string[] {
  return testo.split(/(?<=[.!?…])\s+(?=[A-ZÀ-Ý"«(])/).map((f) => f.trim()).filter(Boolean)
}

/** Indice della frase in corso, stimato in proporzione ai caratteri letti. */
export function fraseCorrente(elenco: string[], tempo: number, durata: number): number {
  if (!durata || !elenco.length) return 0
  const totale = elenco.reduce((s, f) => s + f.length, 0)
  const letti = (Math.min(tempo, durata) / durata) * totale
  let somma = 0
  for (let i = 0; i < elenco.length; i++) {
    somma += elenco[i].length
    if (letti < somma) return i
  }
  return elenco.length - 1
}

export const minuti = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
