import { describe, expect, it } from 'vitest'
import { PASSI, TIPI, normalizza, riepilogo } from './passi'
import { finestraViaggio } from './valida'

const F = finestraViaggio('2027-08-15')

describe('passi', () => {
  it('ci sono i 5 tipi, ognuno con passi che spiegano dove trovare il dato', () => {
    expect(TIPI.map((t) => t.tipo)).toEqual(['volo', 'hotel', 'auto', 'escursione', 'biglietto'])
    for (const t of TIPI) {
      expect(PASSI[t.tipo].length).toBeGreaterThan(2)
      for (const p of PASSI[t.tipo]) expect(p.spiegazione.length).toBeGreaterThan(10)
    }
  })

  it('il volo: normalizza i dati e calcola i fusi dagli aeroporti', () => {
    const r = normalizza('volo', {
      compagnia: 'ITA Airways', codice: 'az 610', data: '2027-08-15', da: 'fco', partenza: '10:30', a: 'JFK', arrivo: '14:05', pnr: 'abc12d',
    }, F)
    expect(r.errori).toEqual({})
    expect(r.dati).toMatchObject({ codice: 'AZ610', da: 'FCO', a: 'JFK', pnr: 'ABC12D', partenza: '10:30', arrivo: '14:05' })
    expect(r.fuso).toBe('America/New_York')
  })

  it('volo con arrivo il giorno dopo: avviso, non blocco', () => {
    const r = normalizza('volo', { compagnia: 'X', codice: 'AZ1', data: '2027-08-15', da: 'JFK', partenza: '22:00', a: 'CUN', arrivo: '01:30', pnr: 'ABC123' }, F)
    expect(r.errori).toEqual({})
    expect(r.avvisi.arrivo).toMatch(/giorno dopo/)
  })

  it('hotel: il check-out deve venire dopo il check-in', () => {
    const r = normalizza('hotel', { nome: 'Casa', indirizzo: 'Tulum', checkin: '2027-08-20', checkout: '2027-08-19', codice: '' }, F)
    expect(r.errori.checkout).toMatch(/dopo/)
  })

  it('riepilogo leggibile', () => {
    const r = normalizza('biglietto', { luogo: 'empire-state-building', data: '2027-08-16', ora: '19:30', codice: 'Q1' }, F)
    expect(riepilogo('biglietto', r.dati).map((x) => x.etichetta)).toContain('Data')
    expect(riepilogo('biglietto', r.dati).find((x) => x.etichetta === 'Ora')?.valore).toBe('19:30')
  })
})
