import { describe, expect, it } from 'vitest'
import { effetti } from './effetti'
import type { Prenotazione } from '../lib/prenotazioni'

const IMP = { dataInizio: '2027-08-15', ordine: 'ny-mx' as const }
const p = (x: Partial<Prenotazione>): Prenotazione => ({
  id: 'x', tipo: 'volo', titolo: 't', dati: {}, data: '2027-08-15', fuso: null, slug: null, allegato: null, creatoDa: null, ...x,
})

describe('effetti delle prenotazioni', () => {
  it('il primo volo verso New York o Cancún suggerisce data e ordine, se diversi da quelli impostati', () => {
    const voli = [p({ id: 'a', data: '2027-08-16', dati: { da: 'FCO', a: 'JFK' } }), p({ id: 'b', data: '2027-08-20', dati: { da: 'JFK', a: 'CUN' } })]
    expect(effetti(voli, IMP).dateSuggerite).toEqual({ dataInizio: '2027-08-16', ordine: 'ny-mx' })
    expect(effetti([p({ data: '2027-08-15', dati: { da: 'FCO', a: 'JFK' } })], IMP).dateSuggerite).toBeUndefined()
    expect(effetti([p({ data: '2027-08-15', dati: { da: 'MAD', a: 'CUN' } })], IMP).dateSuggerite).toEqual({ dataInizio: '2027-08-15', ordine: 'mx-ny' })
  })

  it('un hotel dà il nome della base nei giorni di quel paese', () => {
    const h = p({ tipo: 'hotel', data: '2027-08-19', dati: { nome: 'Casa Tulum', checkin: '2027-08-19', checkout: '2027-08-22' } })
    const e = effetti([h], IMP)
    expect(e.basiDaHotel.get('mx-1')).toBe('Casa Tulum')
    expect(e.basiDaHotel.get('mx-3')).toBe('Casa Tulum')
    expect(e.basiDaHotel.has('mx-4')).toBe(false)
  })

  it('biglietti ed escursioni collegati a un luogo lo bloccano su quell\'orario', () => {
    const b = p({ tipo: 'biglietto', slug: 'empire-state-building', data: '2027-08-16', dati: { ora: '19:30', codice: 'Q1' } })
    expect(effetti([b], IMP).bloccate.get('empire-state-building')).toEqual({ data: '2027-08-16', ora: '19:30', codice: 'Q1', id: 'x' })
  })
})
