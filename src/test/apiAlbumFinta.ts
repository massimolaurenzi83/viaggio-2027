import { vi } from 'vitest'
import type { ApiAlbumConAscolto } from '../lib/ApiAlbumContext'
import type { Foto } from '../lib/album'

export const FOTO: Foto[] = [
  { id: 'f1', autore: 'id-biagio', percorso: 'f1.jpg', paese: 'ny', giorno: 2, slug: 'empire-state-building', scattataIl: '2027-08-16T19:00:00Z', statoHp: 'inviato', cuori: ['id-aurora'] },
  { id: 'f2', autore: 'id-aurora', percorso: 'f2.jpg', paese: 'ny', giorno: 1, slug: null, scattataIl: '2027-08-15T19:00:00Z', statoHp: 'attesa', cuori: [] },
  { id: 'f3', autore: 'id-ciccio', percorso: 'f3.jpg', paese: null, giorno: null, slug: null, scattataIl: null, statoHp: 'attesa', cuori: [] },
]

export function apiAlbumFinta(parziale: Partial<ApiAlbumConAscolto> = {}): ApiAlbumConAscolto {
  return {
    lista: vi.fn(async () => FOTO),
    carica: vi.fn(async () => 'nuova'),
    links: vi.fn(async (p: string[]) => Object.fromEntries(p.map((x) => [x, `https://firmato/${x}`]))),
    cuore: vi.fn(async () => {}), togli: vi.fn(async () => {}), segnaOriginale: vi.fn(async () => {}),
    spazio: vi.fn(async () => 500_000),
    ascolta: vi.fn(() => () => {}),
    ...parziale,
  }
}
