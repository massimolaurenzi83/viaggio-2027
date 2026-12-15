// A quale giorno del viaggio appartiene una foto: si guarda la data dello scatto nell'ora locale di ciascun paese.
import type { Paese } from '../contenuti/tipi'
import { dataDelGiorno, GIORNI, type Impostazioni } from '../lib/itinerario'

const FUSO: Record<Paese, string> = { ny: 'America/New_York', mx: 'America/Cancun' }
const giornoNum = (d: string) => Math.floor(Date.parse(`${d}T12:00:00Z`) / 86400000)

export function giornoDellaFoto(scatto: Date, imp: Pick<Impostazioni, 'dataInizio' | 'ordine'> | null): { paese: Paese; giorno: number } | null {
  if (!imp || Number.isNaN(scatto.getTime())) return null
  // Prima il paese che viene prima nel viaggio (vedi giornoDiViaggio).
  for (const paese of (imp.ordine === 'mx-ny' ? ['mx', 'ny'] : ['ny', 'mx']) as Paese[]) {
    const locale = new Intl.DateTimeFormat('sv', { timeZone: FUSO[paese] }).format(scatto)
    const n = giornoNum(locale) - giornoNum(dataDelGiorno(imp, paese, 1).toISOString().slice(0, 10)) + 1
    if (n >= 1 && n <= GIORNI[paese]) return { paese, giorno: n }
  }
  return null
}
