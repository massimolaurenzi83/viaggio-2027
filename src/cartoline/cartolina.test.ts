import { describe, expect, it } from 'vitest'
import { LUOGHI } from '../contenuti/catalogo'
import { dataOraLocale, impagina, luogoVicino, timbroPer } from './cartolina'

const moma = LUOGHI.find((l) => l.slug === 'moma')!
const chichen = LUOGHI.find((l) => l.slug === 'chichen-itza')!

describe('cartolina: luogo e timbro', () => {
  it('il luogo del catalogo più vicino, entro 2 km; lontano da tutto niente', () => {
    expect(luogoVicino({ lat: 40.7616, lng: -73.9772 })?.slug).toBe('moma')
    expect(luogoVicino({ lat: 41.9028, lng: 12.4964 })).toBeNull() // Roma
  })

  it('timbro di un luogo: nome, paese e fuso del posto', () => {
    expect(timbroPer(moma, new Date('2027-08-16T15:00:00Z'), '2027-08-15')).toEqual({ titolo: 'MoMA', sotto: 'New York', fuso: 'America/New_York' })
    expect(timbroPer(chichen, new Date(), '2027-08-15')).toMatchObject({ titolo: 'Chichén Itzá', sotto: 'Messico', fuso: 'America/Merida' })
  })

  it('senza luogo, prima della partenza: "Da casa" con i giorni che mancano (ora italiana)', () => {
    expect(timbroPer(null, new Date('2026-12-15T22:30:00Z'), '2027-08-15')).toEqual({ titolo: 'Da casa', sotto: 'Mancano 243 giorni', fuso: 'Europe/Rome' })
    expect(timbroPer(null, new Date('2027-08-14T10:00:00Z'), '2027-08-15').sotto).toBe('Si parte domani!')
    expect(timbroPer(null, new Date('2027-08-20T10:00:00Z'), '2027-08-15')).toEqual({ titolo: 'In viaggio', sotto: 'New York × Messico', fuso: 'Europe/Rome' })
    expect(timbroPer(null, new Date('2026-12-15T10:00:00Z'), null).sotto).toBe('Verso New York e il Messico')
  })

  it('data e ora nel fuso del posto', () => {
    expect(dataOraLocale(new Date('2027-08-16T15:05:00Z'), 'America/New_York')).toBe('16 agosto 2027 · 11:05')
    expect(dataOraLocale(new Date('2026-12-15T22:30:00Z'), 'Europe/Rome')).toBe('15 dicembre 2026 · 23:30')
  })
})

describe('cartolina: impaginazione', () => {
  it('foto verticale o orizzontale: la cartolina è sempre 1600×1200 con bordo e striscia per testo e timbro', () => {
    for (const [w, h] of [[4000, 3000], [3000, 4000], [1000, 1000]]) {
      const p = impagina(w, h)
      expect([p.larghezza, p.altezza]).toEqual([1600, 1200])
      // La foto riempie il suo riquadro tagliando il meno possibile, senza deformarsi.
      expect(p.taglio.w / p.taglio.h).toBeCloseTo(p.foto.w / p.foto.h, 2)
      expect(p.taglio.x).toBeGreaterThanOrEqual(0)
      expect(p.taglio.y).toBeGreaterThanOrEqual(0)
      expect(p.taglio.x + p.taglio.w).toBeLessThanOrEqual(w)
      expect(p.taglio.y + p.taglio.h).toBeLessThanOrEqual(h)
      expect(p.foto.x).toBeGreaterThan(0)
    }
  })
})
