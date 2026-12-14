import { describe, expect, it } from 'vitest'
import { statistiche, KM_VOLO } from './statistiche'
import { STATO_VUOTO, type Punteggio, type StatoGiochi } from '../lib/giochi'
import type { Voce } from '../lib/itinerario'
import type { Foto } from '../lib/album'

const p = (id: string, nome: string, x: Partial<Punteggio>): Punteggio =>
  ({ id, nome, colore: '#fff', timbri: 0, quiz: 0, sfide: 0, parole: 0, bingo: 0, totale: 0, primaLinea: null, ...x })
const voce = (id: string, slug: string, giorno: number, momento: Voce['momento']): Voce =>
  ({ id, paese: 'ny', giorno, momento, slug, ordine: 0, motivo: '', aggiornatoDa: null })
const POS: Record<string, { lat: number; lng: number }> = {
  a: { lat: 40.7484, lng: -73.9857 }, b: { lat: 40.7580, lng: -73.9855 }, c: { lat: 40.6892, lng: -74.0445 },
}
const luogo = (s: string) => (POS[s] ? { posizione: POS[s], nome: s.toUpperCase() } : undefined)

describe('statistiche del viaggio', () => {
  it('km a terra tra tappe consecutive dello stesso giorno, più i voli', () => {
    const s = statistiche({ voci: [voce('1', 'a', 1, 'mattina'), voce('2', 'b', 1, 'sera'), voce('3', 'c', 2, 'mattina')], giochi: STATO_VUOTO, album: [], luogo })
    // a→b ≈ 1,06 km; il giorno 2 ha una sola tappa.
    expect(s.kmTerra).toBe(1)
    expect(s.kmVolo).toBe(KM_VOLO)
    expect(s.tappe).toBe(3)
  })

  it('vincitori per categoria; nessun vincitore se nessuno ha punti', () => {
    const giochi: StatoGiochi = { ...STATO_VUOTO, punteggi: [
      p('a', 'Aurora', { quiz: 30, parole: 20, totale: 80 }), p('b', 'Biagio', { quiz: 10, bingo: 50, primaLinea: '2027-08-20T10:00:00Z', totale: 90 }),
    ] }
    const s = statistiche({ voci: [], giochi, album: [], luogo })
    expect(s.vincitori).toEqual({ totale: 'Biagio', quiz: 'Aurora', bingo: 'Biagio', parole: 'Aurora', timbri: null, sfide: null })
  })

  it('foto più votata di ogni giorno, album e sfide insieme; giorni senza cuori saltati', () => {
    const album: Foto[] = [
      { id: 'f1', autore: 'a', percorso: 'f1.jpg', paese: 'ny', giorno: 1, slug: null, scattataIl: null, statoHp: 'attesa', cuori: ['b'] },
      { id: 'f2', autore: 'b', percorso: 'f2.jpg', paese: 'ny', giorno: 1, slug: null, scattataIl: null, statoHp: 'attesa', cuori: ['a', 'c'] },
      { id: 'f3', autore: 'c', percorso: 'f3.jpg', paese: 'ny', giorno: 2, slug: null, scattataIl: null, statoHp: 'attesa', cuori: [] },
    ]
    const giochi = { ...STATO_VUOTO, sfide: [{ id: 's1', partecipante: 'b', slug: 'x', foto: 's.jpg', il: '2027-08-16T18:00:00Z', cuori: ['a'] }] }
    const s = statistiche({ voci: [], giochi, album, luogo, impostazioni: { dataInizio: '2027-08-15', ordine: 'ny-mx' } })
    expect(s.fotoTop.map((f) => [f.paese, f.giorno, f.id, f.cuori])).toEqual([['ny', 1, 'f2', 2], ['ny', 2, 's1', 1]])
  })

  it('canzone del viaggio: il brano proposto più volte, altrimenti il primo', () => {
    const b = (id: string, titolo: string) => ({ id, partecipante: 'a', paese: 'ny' as const, giorno: 1, titolo, artista: 'X', perche: '' })
    expect(statistiche({ voci: [], giochi: { ...STATO_VUOTO, brani: [b('1', 'Uno'), b('2', 'Due'), b('3', 'due ')] }, album: [], luogo }).canzone?.titolo).toBe('Due')
    expect(statistiche({ voci: [], giochi: STATO_VUOTO, album: [], luogo }).canzone).toBeNull()
  })

  it('pagelle: un titolo diverso a testa e voto in base alla classifica', () => {
    const giochi: StatoGiochi = { ...STATO_VUOTO, punteggi: [
      p('a', 'Aurora', { parole: 40, totale: 100 }), p('b', 'Biagio', { timbri: 50, totale: 70 }), p('c', 'Caterina', { totale: 0 }),
    ] }
    const pag = statistiche({ voci: [], giochi, album: [], luogo }).pagelle
    expect(pag.map((x) => [x.nome, x.voto])).toEqual([['Aurora', 10], ['Biagio', 9], ['Caterina', 8]])
    expect(pag[0].titolo).toBe('Poliglotta')
    expect(pag[1].titolo).toBe('Collezionista di timbri')
    expect(new Set(pag.map((x) => x.titolo)).size).toBe(3)
  })
})
