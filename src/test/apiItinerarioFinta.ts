import { vi } from 'vitest'
import type { ApiItinerarioConAscolto } from '../lib/ApiItinerarioContext'
import type { Attivita, Impostazioni, Voce } from '../lib/itinerario'

export const IMPOSTAZIONI: Impostazioni = { dataInizio: '2027-08-15', ritmo: 'medio', ordine: 'ny-mx', generato: {} }

export const VOCI: Voce[] = [
  { id: 'v1', paese: 'ny', giorno: 1, momento: 'mattina', slug: 'empire-state-building', ordine: 0, motivo: "4 su 5 l'hanno votata · 18 punti", aggiornatoDa: 'c' },
  { id: 'v2', paese: 'ny', giorno: 1, momento: 'pomeriggio', slug: 'pizza', ordine: 0, motivo: 'A pranzo · 2 su 5', aggiornatoDa: 'c' },
]

/** API dell'itinerario finta per i test delle pagine. `ascolta` conserva la funzione per simulare gli arrivi in tempo reale. */
export function apiItinerarioFinta(parziale: Partial<Record<keyof ApiItinerarioConAscolto, unknown>> = {}) {
  const ascoltatori: ((a?: Attivita) => void)[] = []
  const api = {
    impostazioni: vi.fn(async () => IMPOSTAZIONI),
    voci: vi.fn(async (): Promise<Voce[]> => []),
    attivita: vi.fn(async (): Promise<Attivita[]> => []),
    salva: vi.fn(async () => null),
    sposta: vi.fn(async () => null),
    riordina: vi.fn(async () => null),
    togli: vi.fn(async () => null),
    aggiungi: vi.fn(async () => 'nuovo'),
    annulla: vi.fn(async () => null),
    impostaViaggio: vi.fn(async () => null),
    ascolta: vi.fn((f: (a?: Attivita) => void) => { ascoltatori.push(f); return () => {} }),
    /** Solo nei test: simula un'attività arrivata in tempo reale. */
    arriva: (a: Attivita) => ascoltatori.forEach((f) => f(a)),
    ...parziale,
  }
  return api as typeof api & ApiItinerarioConAscolto
}
