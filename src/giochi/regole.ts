// Regole dei giochi che non dipendono dal database: traguardi del passaporto, vicinanza, cartella e linee del bingo.
import { ELENCO } from '../contenuti/elenco'

/** Gli stessi valori della funzione punteggi() nel database (migrazione 20261218000001_giochi.sql). */
export const PUNTI = { timbro: 10, quiz: 5, sfida: 15, cuore: 2, parola: 10, linea: 50 } as const

/** Entro questa distanza il timbro vale come "eravamo lì davvero". */
export const VICINO_METRI = 500

type Punto = { lat: number; lng: number }
export function distanzaMetri(a: Punto, b: Punto): number {
  const r = 6371000, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(h))
}

export type Traguardo = { id: string; nome: string; descrizione: string; progresso: number; totale: number; fatto: boolean }

const voce = new Map(ELENCO.map((v) => [v.slug, v]))
const MAYA = /^(chichen-itza|coba|tulum-zona-archeologica|uxmal-ruta-puuc|ek-balam|mayapan|izamal)$/

const REGOLE: { id: string; nome: string; descrizione: string; totale: number; conta(slug: string): boolean }[] = [
  { id: 'primo', nome: 'Primo timbro', descrizione: 'Il viaggio è cominciato', totale: 1, conta: () => true },
  { id: 'newyorkese', nome: 'Newyorkese', descrizione: '8 luoghi di New York', totale: 8, conta: (s) => voce.get(s)?.paese === 'ny' && voce.get(s)?.categoria === 'luogo' },
  { id: 'buongustaio', nome: 'Buongustaio', descrizione: '5 assaggi timbrati', totale: 5, conta: (s) => voce.get(s)?.categoria === 'cibo' },
  { id: 'cenote', nome: 'Esploratore dei cenote', descrizione: '5 cenote', totale: 5, conta: (s) => s.includes('cenote') },
  { id: 'maya', nome: 'Archeologo maya', descrizione: '3 città maya', totale: 3, conta: (s) => MAYA.test(s) },
]

export function traguardi(timbri: string[]): Traguardo[] {
  const unici = [...new Set(timbri)]
  return REGOLE.map(({ conta, ...r }) => {
    const progresso = Math.min(r.totale, unici.filter(conta).length)
    return { ...r, progresso, fatto: progresso >= r.totale }
  })
}

// Bingo ------------------------------------------------------------------------------------------

function seme(testo: string): number {
  let h = 2166136261
  for (const c of testo) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

/** 25 caselle scelte e mescolate in modo fisso per quella persona (stesso id → stessa cartella). */
export function mescolaCartella(tutte: string[], idPersona: string): string[] {
  let s = seme(idPersona)
  const casuale = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const a = [...tutte]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(casuale() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a.slice(0, 25)
}

const LINEE: number[][] = [
  ...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c)),
  ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
]

/** Le linee complete (righe, colonne, diagonali) date le caselle segnate. */
export function linee(segnate: number[]): number[][] {
  const s = new Set(segnate)
  return LINEE.filter((l) => l.every((c) => s.has(c)))
}
