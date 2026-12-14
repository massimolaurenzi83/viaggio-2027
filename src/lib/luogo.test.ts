import { describe, it, expect } from 'vitest'
import { ETICHETTE, linkMappa, oraLocale, urlFoto } from './luogo'

const AGOSTO = new Date('2027-08-20T12:00:00Z')

describe('oraLocale', () => {
  it('New York ad agosto: 6 ore indietro', () => {
    expect(oraLocale('America/New_York', AGOSTO)).toEqual({ ora: '08:00', differenza: "6 h indietro rispetto all'Italia" })
  })
  it('Cancún: 7 ore indietro', () => {
    expect(oraLocale('America/Cancun', AGOSTO)).toEqual({ ora: '07:00', differenza: "7 h indietro rispetto all'Italia" })
  })
  it('Mérida: 8 ore indietro', () => {
    expect(oraLocale('America/Merida', AGOSTO)).toEqual({ ora: '06:00', differenza: "8 h indietro rispetto all'Italia" })
  })
})

describe('linkMappa', () => {
  it('cerca il luogo su Google Maps', () => {
    expect(linkMappa({ mappa: 'Cenote Suytun, Valladolid' }))
      .toBe('https://www.google.com/maps/search/?api=1&query=Cenote%20Suytun%2C%20Valladolid')
  })
})

describe('urlFoto', () => {
  it('aggiunge la base dell\'app e sceglie la versione piccola', () => {
    expect(urlFoto('foto/pizza/1.webp')).toBe('/foto/pizza/1.webp')
    expect(urlFoto('foto/pizza/1.webp', true)).toBe('/foto/pizza/1-piccola.webp')
  })
})

describe('ETICHETTE', () => {
  it('testi delle etichette', () => {
    expect(ETICHETTE['in-stagione'].testo).toBe('In stagione ad agosto')
    expect(ETICHETTE.sargassum.testo).toBe('Possibile sargassum')
    expect(ETICHETTE.lontano.testo).toBe('Serve una notte in più')
    expect(ETICHETTE['orari-da-verificare'].testo).toBe('Date e orari da verificare')
  })
})
