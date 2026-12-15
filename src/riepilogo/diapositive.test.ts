import { describe, expect, it } from 'vitest'
import { diapositive } from './diapositive'
import type { Statistiche } from './statistiche'

const BASE: Statistiche = {
  kmTerra: 412, kmVolo: 18070, tappe: 38, timbri: 120, luoghiTimbrati: 30, foto: 640,
  vincitori: { totale: 'Aurora', quiz: 'Biagio', bingo: null, parole: 'Aurora', timbri: null, sfide: null },
  fotoTop: [{ id: 'f', paese: 'ny', giorno: 1, percorso: 'f.jpg', sfida: false, autore: 'b', cuori: 3 }],
  canzone: { id: 'c', partecipante: 'a', paese: 'ny', giorno: 1, titolo: 'Empire State of Mind', artista: 'Jay-Z', perche: '' },
  pagelle: [{ id: 'a', nome: 'Aurora', colore: '#f0f', titolo: 'Poliglotta', motivo: 'ha parlato', voto: 10 }],
}
const nome = (id: string) => ({ a: 'Aurora', b: 'Biagio' })[id] ?? '?'

describe('diapositive del filmato', () => {
  it('sequenza completa con numeri, vincitori, foto, canzone e pagelle', () => {
    const d = diapositive(BASE, nome)
    expect(d.map((x) => x.tipo)).toEqual(['apertura', 'numero', 'numero', 'vincitori', 'foto', 'canzone', 'pagella', 'chiusura'])
    expect(d[1]).toMatchObject({ grande: '18.482 km', titolo: 'Abbiamo percorso' })
    expect(d[3].righe).toEqual(['🏆 Classifica: Aurora', '🧠 Quiz: Biagio', '🗣️ Parole: Aurora'])
    expect(d[4]).toMatchObject({ titolo: 'New York · giorno 1', sotto: 'di Biagio · 3 ❤️', foto: { percorso: 'f.jpg', sfida: false }, paese: 'ny' })
    expect(d[6]).toMatchObject({ titolo: 'Aurora', grande: 'Poliglotta', sotto: 'ha parlato · voto 10' })
  })

  it('con pochi dati le diapositive vuote si saltano', () => {
    const d = diapositive({ ...BASE, vincitori: { totale: null, quiz: null, bingo: null, parole: null, timbri: null, sfide: null }, fotoTop: [], canzone: null, pagelle: [] }, nome)
    expect(d.map((x) => x.tipo)).toEqual(['apertura', 'numero', 'numero', 'chiusura'])
  })

  it('durata totale intorno al minuto', () => {
    const d = diapositive({ ...BASE, fotoTop: Array(6).fill(BASE.fotoTop[0]), pagelle: Array(5).fill(BASE.pagelle[0]) }, nome)
    const s = d.reduce((n, x) => n + x.durata, 0) / 1000
    expect(s).toBeGreaterThan(45); expect(s).toBeLessThan(80)
  })
})
