import { vi } from 'vitest'
import type { ApiConAscolto } from '../lib/ApiVotiContext'
import type { Avanzamento, RigaClassifica, StatoPronti, StatoVoto, Valore } from '../lib/voti'

export const STATO_APERTO: StatoVoto = { votoSegreto: false, votazioneAperta: true, sbloccata: { ny: true, mx: true } }

export const AVANZAMENTO: Avanzamento[] = [
  { id: 'c', nome: 'Ciccio', colore: '#FF4FA0', avatar: 'plane', ny: { votati: 2, totale: 2 }, mx: { votati: 0, totale: 1 } },
  { id: 'b', nome: 'Biagio', colore: '#28E0C8', avatar: null, ny: { votati: 1, totale: 2 }, mx: { votati: 0, totale: 1 } },
]

/** API del voto finta per i test delle pagine: ogni metodo è un vi.fn con risposte ragionevoli. */
export function apiFinta(parziale: Partial<Record<keyof ApiConAscolto, unknown>> = {}) {
  const api = {
    vota: vi.fn(async (_slug: string, _valore: Valore) => {}),
    togliVoto: vi.fn(async () => {}),
    usaJolly: vi.fn(async () => {}),
    togliJolly: vi.fn(async () => {}),
    mieiJolly: vi.fn(async () => ({})),
    mieiVoti: vi.fn(async () => new Map<string, Valore>()),
    avanzamento: vi.fn(async () => AVANZAMENTO),
    classifica: vi.fn(async (): Promise<RigaClassifica[]> => []),
    stato: vi.fn(async () => STATO_APERTO),
    impostaVoto: vi.fn(async () => {}),
    attivaLuogo: vi.fn(async () => {}),
    luoghiAdmin: vi.fn(async () => []),
    disattivati: vi.fn(async () => new Set<string>()),
    salvaProfilo: vi.fn(async () => {}),
    mioConsiglio: vi.fn(async (): Promise<string | null> => null),
    pronti: vi.fn(async (): Promise<StatoPronti> => ({ mie_voci: [], gruppo: [], mie: [], persone: [] })),
    segnaPronto: vi.fn(async () => {}),
    aggiungiMia: vi.fn(async () => 1),
    segnaMia: vi.fn(async () => {}),
    togliMia: vi.fn(async () => {}),
    ascolta: vi.fn(() => () => {}),
    ...parziale,
  }
  return api as typeof api & ApiConAscolto
}
