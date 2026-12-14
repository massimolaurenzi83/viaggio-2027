import { vi } from 'vitest'
import type { ApiPrenotazioniConAscolto } from '../lib/ApiPrenotazioniContext'
import type { NuovaPrenotazione, Prenotazione } from '../lib/prenotazioni'

export const VOLO: Prenotazione = {
  id: 'p1', tipo: 'volo', titolo: 'Volo AZ610 FCO → JFK', data: '2027-08-15', fuso: 'America/New_York', slug: null, allegato: 'a/conferma.pdf', creatoDa: 'b',
  dati: { compagnia: 'ITA Airways', codice: 'AZ610', data: '2027-08-15', da: 'FCO', partenza: '10:30', a: 'JFK', arrivo: '14:05', pnr: 'ABC12D' },
}

export function apiPrenotazioniFinta(parziale: Partial<Record<keyof ApiPrenotazioniConAscolto, unknown>> = {}) {
  const api = {
    lista: vi.fn(async (): Promise<Prenotazione[]> => []),
    salva: vi.fn(async (_p: NuovaPrenotazione) => 'nuova'),
    togli: vi.fn(async () => {}),
    caricaAllegato: vi.fn(async () => 'uuid/conferma.pdf'),
    linkAllegato: vi.fn(async () => 'https://firmato/1'),
    ascolta: vi.fn(() => () => {}),
    ...parziale,
  }
  return api as typeof api & ApiPrenotazioniConAscolto
}
