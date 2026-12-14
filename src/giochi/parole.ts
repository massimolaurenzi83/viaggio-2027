// Parole del giorno: slang di New York, spagnolo messicano e maya yucateco (src/contenuti/parole.json).
import elenco from '../contenuti/parole.json'
import type { Paese } from '../contenuti/tipi'
import { dataDelGiorno, GIORNI, type Impostazioni } from '../lib/itinerario'

export type Lingua = 'en' | 'es' | 'yua'
export type Parola = { id: string; lingua: Lingua; parola: string; pronuncia: string; significato: string; esempio: string; contesto: string }
export const PAROLE = elenco as Parola[]
export const NOME_LINGUA: Record<Lingua, string> = { en: 'Slang di New York', es: 'Spagnolo messicano', yua: 'Maya yucateco' }
/** Voce per la pronuncia: per il maya, che non ha voci sintetiche, si usa lo spagnolo. */
export const VOCE_LINGUA: Record<Lingua, string> = { en: 'en-US', es: 'es-MX', yua: 'es-MX' }

const giorno = (data: string) => Math.floor(Date.parse(`${data}T12:00:00Z`) / 86400000)

export function paeseDelGiorno(data: string, imp: Pick<Impostazioni, 'dataInizio' | 'ordine'>): Paese {
  const d = giorno(data)
  for (const p of ['ny', 'mx'] as Paese[]) {
    const inizio = giorno(dataDelGiorno(imp, p, 1).toISOString().slice(0, 10))
    if (d >= inizio && d < inizio + GIORNI[p]) return p
  }
  return d % 2 === 0 ? 'ny' : 'mx'
}

export function parolaDelGiorno(data: string, imp: Pick<Impostazioni, 'dataInizio' | 'ordine'>): Parola {
  const p = paeseDelGiorno(data, imp)
  const lista = PAROLE.filter((x) => (p === 'ny' ? x.lingua === 'en' : x.lingua !== 'en'))
  return lista[((giorno(data) * 7) % lista.length + lista.length) % lista.length]
}

/** Data di oggi nel fuso del telefono (AAAA-MM-GG). */
export const oggi = () => new Date().toLocaleDateString('sv')
