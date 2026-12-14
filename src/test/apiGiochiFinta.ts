import { vi } from 'vitest'
import type { ApiGiochiConAscolto } from '../lib/ApiGiochiContext'
import { STATO_VUOTO, type StatoGiochi } from '../lib/giochi'

export const ID = { Ciccio: 'id-ciccio', Aurora: 'id-aurora', Biagio: 'id-biagio' }

export const PUNTEGGI: StatoGiochi['punteggi'] = [
  { id: ID.Aurora, nome: 'Aurora', colore: '#FF2E88', timbri: 20, quiz: 5, sfide: 17, parole: 10, bingo: 50, totale: 102, primaLinea: '2027-08-17T15:00:00Z' },
  { id: ID.Ciccio, nome: 'Ciccio', colore: '#FFB020', timbri: 10, quiz: 0, sfide: 0, parole: 0, bingo: 0, totale: 10, primaLinea: null },
  { id: ID.Biagio, nome: 'Biagio', colore: '#22D3EE', timbri: 0, quiz: 0, sfide: 0, parole: 0, bingo: 0, totale: 0, primaLinea: null },
]

export function apiGiochiFinta(stato: Partial<StatoGiochi> = {}, extra: Partial<ApiGiochiConAscolto> = {}): ApiGiochiConAscolto {
  return {
    stato: vi.fn(async () => ({ ...STATO_VUOTO, punteggi: PUNTEGGI, ...stato })),
    checkIn: vi.fn(async () => {}), rispondiQuiz: vi.fn(async () => {}), inviaSfida: vi.fn(async () => 's1'),
    linkFoto: vi.fn(async (p: string) => `https://firmato/${p}`), cuoreSfida: vi.fn(async () => {}),
    hoUsato: vi.fn(async () => {}), confermaParola: vi.fn(async () => {}),
    cartellaBingo: vi.fn(async (c: string[]) => c), segnaBingo: vi.fn(async () => {}),
    proponiBrano: vi.fn(async () => {}), togliBrano: vi.fn(async () => {}), impostaPlaylist: vi.fn(async () => {}),
    ascolta: vi.fn(() => () => {}),
    ...extra,
  }
}
