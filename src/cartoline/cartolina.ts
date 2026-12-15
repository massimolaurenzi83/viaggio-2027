// Cartoline dal viaggio: la parte che non disegna (luogo vicino, timbro, data e ora locale, impaginazione).
import { LUOGHI } from '../contenuti/catalogo'
import type { Luogo } from '../contenuti/tipi'
import { distanzaMetri } from '../giochi/regole'

export type Timbro = { titolo: string; sotto: string; fuso: string }
type Punto = { lat: number; lng: number }

/** Entro questa distanza il luogo del catalogo diventa il timbro proposto. */
const VICINO_METRI = 2000

/** I luoghi che possono fare da timbro (i cibi no). */
export const LUOGHI_TIMBRO = LUOGHI.filter((l) => l.categoria === 'luogo').sort((a, b) => a.nome.localeCompare(b.nome, 'it'))

export function luogoVicino(qui: Punto): Luogo | null {
  let migliore: Luogo | null = null, distanza = Infinity
  for (const l of LUOGHI_TIMBRO) {
    const d = distanzaMetri(qui, l.posizione)
    if (d < distanza) { distanza = d; migliore = l }
  }
  return distanza <= VICINO_METRI ? migliore : null
}

const giornoRoma = (d: Date) => Math.floor(Date.parse(new Intl.DateTimeFormat('sv', { timeZone: 'Europe/Rome' }).format(d) + 'T12:00:00Z') / 86400000)

/** Il timbro: il luogo scelto, oppure "Da casa" con il conto alla rovescia (o "In viaggio" dopo la partenza). */
export function timbroPer(luogo: Luogo | null, adesso: Date, partenza: string | null): Timbro {
  if (luogo) {
    return { titolo: luogo.nome, sotto: luogo.paese === 'ny' ? 'New York' : 'Messico', fuso: luogo.fuso ?? (luogo.paese === 'ny' ? 'America/New_York' : 'America/Cancun') }
  }
  if (!partenza) return { titolo: 'Da casa', sotto: 'Verso New York e il Messico', fuso: 'Europe/Rome' }
  const mancano = Math.floor(Date.parse(partenza + 'T12:00:00Z') / 86400000) - giornoRoma(adesso)
  if (mancano <= 0) return { titolo: 'In viaggio', sotto: 'New York × Messico', fuso: 'Europe/Rome' }
  return { titolo: 'Da casa', sotto: mancano === 1 ? 'Si parte domani!' : `Mancano ${mancano} giorni`, fuso: 'Europe/Rome' }
}

export function dataOraLocale(adesso: Date, fuso: string): string {
  const data = new Intl.DateTimeFormat('it-IT', { timeZone: fuso, day: 'numeric', month: 'long', year: 'numeric' }).format(adesso)
  const ora = new Intl.DateTimeFormat('it-IT', { timeZone: fuso, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(adesso)
  return `${data} · ${ora}`
}

type Rettangolo = { x: number; y: number; w: number; h: number }
/**
 * Cartolina 1600×1200: bordo bianco, foto in alto, striscia in basso per messaggio, firma e timbro.
 * "taglio" è la parte della foto originale da usare (centrata), con le stesse proporzioni del riquadro.
 */
export function impagina(larghezzaFoto: number, altezzaFoto: number) {
  const larghezza = 1600, altezza = 1200, bordo = 40
  const foto: Rettangolo = { x: bordo, y: bordo, w: larghezza - 2 * bordo, h: 860 }
  const k = Math.min(larghezzaFoto / foto.w, altezzaFoto / foto.h)
  const w = Math.min(larghezzaFoto, foto.w * k), h = Math.min(altezzaFoto, foto.h * k)
  const taglio: Rettangolo = { x: Math.max(0, (larghezzaFoto - w) / 2), y: Math.max(0, (altezzaFoto - h) / 2), w, h }
  const striscia: Rettangolo = { x: bordo, y: foto.y + foto.h + 20, w: foto.w, h: altezza - (foto.y + foto.h + 20) - bordo }
  return { larghezza, altezza, foto, taglio, striscia }
}
