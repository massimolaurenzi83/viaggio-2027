// Cosa cambiano le prenotazioni nell'itinerario. Solo suggerimenti e segni: l'itinerario non si riscrive da solo.
import type { Paese } from '../contenuti/tipi'
import type { Prenotazione } from '../lib/prenotazioni'
import { dataDelGiorno, GIORNI, type Impostazioni } from '../lib/itinerario'

const VERSO: Record<string, Paese> = { JFK: 'ny', LGA: 'ny', EWR: 'ny', CUN: 'mx', MID: 'mx', CZM: 'mx', TQO: 'mx' }
const iso = (d: Date) => d.toISOString().slice(0, 10)

export type Effetti = {
  /** Dal primo volo che arriva a New York o in Messico, se diverso dalle impostazioni. */
  dateSuggerite?: { dataInizio: string; ordine: Impostazioni['ordine'] }
  /** Chiave "<paese>-<giorno>" → nome dell'hotel dove si dorme quella notte. */
  basiDaHotel: Map<string, string>
  /** Luoghi con biglietto o escursione prenotata. */
  bloccate: Map<string, { data: string; ora: string; codice: string; id: string }>
}

export function effetti(lista: Prenotazione[], imp: Pick<Impostazioni, 'dataInizio' | 'ordine'>): Effetti {
  const ordinate = [...lista].sort((a, b) => a.data.localeCompare(b.data) || (a.dati.partenza ?? '').localeCompare(b.dati.partenza ?? ''))
  const primo = ordinate.find((p) => p.tipo === 'volo' && VERSO[p.dati.a ?? ''] && !VERSO[p.dati.da ?? ''])
  let dateSuggerite: Effetti['dateSuggerite']
  if (primo) {
    const ordine = VERSO[primo.dati.a] === 'ny' ? 'ny-mx' : 'mx-ny'
    if (primo.data !== imp.dataInizio || ordine !== imp.ordine) dateSuggerite = { dataInizio: primo.data, ordine }
  }

  const basiDaHotel = new Map<string, string>()
  for (const h of ordinate.filter((p) => p.tipo === 'hotel' && p.dati.checkin && p.dati.checkout)) {
    for (const paese of ['ny', 'mx'] as const) {
      for (let g = 1; g <= GIORNI[paese]; g++) {
        const d = iso(dataDelGiorno(imp, paese, g))
        if (d >= h.dati.checkin && d < h.dati.checkout) basiDaHotel.set(`${paese}-${g}`, h.dati.nome)
      }
    }
  }

  const bloccate: Effetti['bloccate'] = new Map()
  for (const p of ordinate) {
    if ((p.tipo === 'biglietto' || p.tipo === 'escursione') && p.slug) {
      bloccate.set(p.slug, { data: p.data, ora: p.dati.ora ?? '', codice: p.dati.codice ?? '', id: p.id })
    }
  }
  return { dateSuggerite, basiDaHotel, bloccate }
}
