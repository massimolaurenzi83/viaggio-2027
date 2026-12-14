// Itinerario condiviso: chiamate al database (migrazione 20261216000001_itinerario.sql) e funzioni pure su date e mappe.
import type { Luogo, Paese } from '../contenuti/tipi'
import type { Momento, Ritmo, Tappa } from '../itinerario/genera'
import { ErroreServer } from './sessione'

export class ErroreNonAnnullabile extends Error { name = 'ErroreNonAnnullabile' }

export type Impostazioni = {
  dataInizio: string
  ritmo: Ritmo
  ordine: 'ny-mx' | 'mx-ny'
  generato: Partial<Record<Paese, { il: string; voti: Record<string, number> }>>
}
export type Voce = { id: string; paese: Paese; giorno: number; momento: Momento; slug: string; ordine: number; motivo: string; aggiornatoDa: string | null }
export type Attivita = { id: number; chi: string | null; quando: string; tipo: string; testo: string; annullata: boolean }

export const GIORNI: Record<Paese, number> = { ny: 4, mx: 10 }
const SETTIMANA = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab']
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']

/** Data (a mezzogiorno UTC, così il fuso non la sposta) di un giorno di viaggio. */
export function dataDelGiorno(imp: Pick<Impostazioni, 'dataInizio' | 'ordine'>, paese: Paese, giorno: number): Date {
  const primo = imp.ordine === 'ny-mx' ? 'ny' : 'mx'
  const scarto = paese === primo ? 0 : GIORNI[primo]
  const d = new Date(`${imp.dataInizio}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + scarto + giorno - 1)
  return d
}
export const etichettaData = (d: Date) => `${SETTIMANA[d.getUTCDay()]} ${d.getUTCDate()} ${MESI[d.getUTCMonth()]}`

export function linkPortamiLi(l: Pick<Luogo, 'mappa' | 'posizione'>, os: string): string {
  const q = encodeURIComponent(l.mappa)
  return os === 'ios'
    ? `https://maps.apple.com/?q=${q}&ll=${l.posizione.lat},${l.posizione.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`
}

/** I voti sono cambiati rispetto a quando l'itinerario è stato generato? */
export function votiCambiati(alMomento: Record<string, number> | undefined, attuali: { slug: string; punteggio: number }[]): boolean {
  if (!alMomento) return false
  const ora = Object.fromEntries(attuali.filter((r) => r.punteggio > 0).map((r) => [r.slug, r.punteggio]))
  const chiavi = new Set([...Object.keys(alMomento), ...Object.keys(ora)])
  for (const k of chiavi) if ((alMomento[k] ?? 0) !== (ora[k] ?? 0)) return true
  return false
}

type Risposta = { data: unknown; error: { message: string } | null }
type ClientItinerario = {
  rpc(funzione: string, argomenti?: Record<string, unknown>): PromiseLike<Risposta>
  from(tabella: string): {
    select(colonne: string): { order(c: string, o?: { ascending: boolean }): { limit(n: number): PromiseLike<Risposta> } } & PromiseLike<Risposta>
  }
}

export function creaApiItinerario(client: ClientItinerario) {
  async function chiama(funzione: string, argomenti: Record<string, unknown>) {
    let r: Risposta
    try { r = await client.rpc(funzione, argomenti) } catch (e) { throw new ErroreServer(String(e)) }
    if (r.error) {
      if (/non più annullabile/.test(r.error.message)) throw new ErroreNonAnnullabile(r.error.message)
      throw new ErroreServer(r.error.message)
    }
    return r.data
  }
  async function leggi<T>(p: PromiseLike<Risposta>): Promise<T> {
    let r: Risposta
    try { r = await p } catch (e) { throw new ErroreServer(String(e)) }
    if (r.error) throw new ErroreServer(r.error.message)
    return (r.data ?? []) as T
  }
  return {
    async impostazioni(): Promise<Impostazioni> {
      type Riga = { data_inizio: string; ritmo: Ritmo; ordine: 'ny-mx' | 'mx-ny'; generato: Impostazioni['generato'] }
      const [r] = await leggi<Riga[]>(client.from('itinerary_settings').select('data_inizio, ritmo, ordine, generato'))
      return { dataInizio: r.data_inizio, ritmo: r.ritmo, ordine: r.ordine, generato: r.generato ?? {} }
    },
    async voci(): Promise<Voce[]> {
      type Riga = { id: string; paese: Paese; giorno: number; momento: Momento; slug: string; ordine: number; motivo: string; aggiornato_da: string | null }
      const righe = await leggi<Riga[]>(client.from('itinerary_items').select('id, paese, giorno, momento, slug, ordine, motivo, aggiornato_da'))
      return righe.map((r) => ({ id: r.id, paese: r.paese, giorno: r.giorno, momento: r.momento, slug: r.slug, ordine: r.ordine, motivo: r.motivo, aggiornatoDa: r.aggiornato_da }))
    },
    attivita: () => leggi<Attivita[]>(client.from('activity').select('id, chi, quando, tipo, testo, annullata').order('id', { ascending: false }).limit(100)),
    salva: (paese: Paese, tappe: Tappa[], voti: Record<string, number>) =>
      chiama('salva_itinerario', { p_paese: paese, p_tappe: tappe, p_voti: voti }),
    sposta: (id: string, giorno: number, momento: Momento, ordine: number) =>
      chiama('sposta_tappa', { p_id: id, p_giorno: giorno, p_momento: momento, p_ordine: ordine }),
    riordina: (paese: Paese, giorno: number, momento: Momento, ids: string[]) =>
      chiama('riordina', { p_paese: paese, p_giorno: giorno, p_momento: momento, p_ids: ids }),
    togli: (id: string) => chiama('togli_tappa', { p_id: id }),
    aggiungi: (paese: Paese, slug: string, giorno: number, momento: Momento) =>
      chiama('aggiungi_tappa', { p_paese: paese, p_slug: slug, p_giorno: giorno, p_momento: momento }),
    annulla: (id: number) => chiama('annulla', { p_activity_id: id }),
    impostaViaggio: (dataInizio: string, ritmo: Ritmo, ordine: 'ny-mx' | 'mx-ny') =>
      chiama('imposta_viaggio', { p_data_inizio: dataInizio, p_ritmo: ritmo, p_ordine: ordine }),
  }
}
export type ApiItinerario = ReturnType<typeof creaApiItinerario>

/** Minuti di scarto da UTC di un fuso in una data (es. New York in agosto: -240). */
function scartoMinuti(fuso: string, data: Date): number {
  const parti = new Intl.DateTimeFormat('en-US', { timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(data)
  const v = (t: string) => Number(parti.find((p) => p.type === t)?.value)
  return Math.round((Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute')) - data.getTime()) / 60000)
}

/** Avviso quando si cambia fuso fra un giorno e il successivo; null se l'ora non cambia. */
export function cambioOrologio(da: string, a: string, data: Date): string | null {
  const ore = (scartoMinuti(a, data) - scartoMinuti(da, data)) / 60
  if (ore === 0) return null
  const quante = Math.abs(ore) === 1 ? "un'ora" : `${Math.abs(ore)} ore`
  return `Orologi ${ore < 0 ? 'indietro' : 'avanti'} di ${quante}`
}

export function tempoFa(quando: string, adesso: Date = new Date()): string {
  const minuti = Math.floor((adesso.getTime() - new Date(quando).getTime()) / 60000)
  if (minuti < 1) return 'adesso'
  if (minuti < 60) return `${minuti} min fa`
  const ore = Math.floor(minuti / 60)
  if (ore < 24) return ore === 1 ? '1 ora fa' : `${ore} ore fa`
  const giorni = Math.floor(ore / 24)
  return giorni === 1 ? 'ieri' : `${giorni} giorni fa`
}
