// Dove siamo nel viaggio e qual è la prossima tappa, sempre nell'ora locale del paese.
import type { Paese } from '../contenuti/tipi'
import { dataDelGiorno, GIORNI, type Impostazioni, type Voce } from '../lib/itinerario'
import type { Momento } from '../itinerario/genera'

export const FUSO_PAESE: Record<Paese, string> = { ny: 'America/New_York', mx: 'America/Cancun' }
/** Ora indicativa di inizio di ogni momento e fino a quando la tappa resta "quella di adesso". */
export const ORARI_MOMENTO: Record<Momento, { inizio: string; fine: string }> = {
  mattina: { inizio: '09:30', fine: '14:30' },
  pomeriggio: { inizio: '14:30', fine: '19:30' },
  sera: { inizio: '19:30', fine: '22:30' },
}
const ORDINE_MOMENTI: Momento[] = ['mattina', 'pomeriggio', 'sera']

/** Scarto (ms) tra l'ora locale del fuso e UTC in quell'istante. */
function scarto(istante: number, fuso: string): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(istante)).map((x) => [x.type, x.value]))
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - istante
}

/** L'istante in cui in quel fuso sono le "ora" del giorno "data" (AAAA-MM-GG, HH:MM). */
export function istanteLocale(data: string, ora: string, fuso: string): Date {
  const [a, m, g] = data.split('-').map(Number)
  const [h, min] = ora.split(':').map(Number)
  const comeUtc = Date.UTC(a, m - 1, g, h, min)
  let t = comeUtc - scarto(comeUtc, fuso)
  t = comeUtc - scarto(t, fuso) // seconda passata: giusto anche a cavallo dei cambi d'ora
  return new Date(t)
}

const dataIn = (istante: Date, fuso: string) => new Intl.DateTimeFormat('sv', { timeZone: fuso }).format(istante)
const iso = (d: Date) => d.toISOString().slice(0, 10)

type Imp = Pick<Impostazioni, 'dataInizio' | 'ordine'>
export type GiornoDiViaggio = { paese: Paese; giorno: number } | 'prima' | 'dopo'

/** Si guarda prima il paese che viene prima nel viaggio: l'ultima sera in Messico (mx-ny) a New York è già il giorno dopo. */
export function giornoDiViaggio(ora: Date, imp: Imp): GiornoDiViaggio {
  for (const paese of (imp.ordine === 'mx-ny' ? ['mx', 'ny'] : ['ny', 'mx']) as Paese[]) {
    const oggi = dataIn(ora, FUSO_PAESE[paese])
    for (let g = 1; g <= GIORNI[paese]; g++) if (iso(dataDelGiorno(imp, paese, g)) === oggi) return { paese, giorno: g }
  }
  const primo = imp.ordine === 'mx-ny' ? 'mx' : 'ny'
  return dataIn(ora, FUSO_PAESE[primo]) < iso(dataDelGiorno(imp, primo, 1)) ? 'prima' : 'dopo'
}

export type Prossima = { voce: Voce; inizio: Date; fine: Date; data: string; fuso: string }

/** Tutte le tappe in ordine di tempo, con il loro intervallo nell'ora locale del paese. */
export function tappeNelTempo(voci: Voce[], imp: Imp, fusoDi: (v: Voce) => string = (v) => FUSO_PAESE[v.paese]): Prossima[] {
  return voci.map((voce) => {
    const data = iso(dataDelGiorno(imp, voce.paese, voce.giorno))
    const fuso = fusoDi(voce)
    const o = ORARI_MOMENTO[voce.momento]
    return { voce, data, fuso, inizio: istanteLocale(data, o.inizio, fuso), fine: istanteLocale(data, o.fine, fuso) }
  }).sort((a, b) => a.inizio.getTime() - b.inizio.getTime()
    || ORDINE_MOMENTI.indexOf(a.voce.momento) - ORDINE_MOMENTI.indexOf(b.voce.momento) || a.voce.ordine - b.voce.ordine)
}

export function prossimaTappa(voci: Voce[], imp: Imp, ora: Date, fusoDi?: (v: Voce) => string): Prossima | null {
  return tappeNelTempo(voci, imp, fusoDi).find((t) => t.fine.getTime() > ora.getTime()) ?? null
}
