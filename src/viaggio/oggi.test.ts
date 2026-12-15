import { describe, expect, it } from 'vitest'
import { giornoDiViaggio, istanteLocale, prossimaTappa } from './oggi'
import type { Voce } from '../lib/itinerario'

const IMP = { dataInizio: '2027-08-15', ordine: 'ny-mx' as const }
const v = (id: string, paese: 'ny' | 'mx', giorno: number, momento: Voce['momento'], ordine = 0): Voce =>
  ({ id, paese, giorno, momento, slug: id, ordine, motivo: '', aggiornatoDa: null })

describe('oggi in viaggio', () => {
  it('ora locale di un fuso → istante giusto (agosto: NY UTC-4, Cancún UTC-5, Mérida UTC-6)', () => {
    expect(istanteLocale('2027-08-16', '09:30', 'America/New_York').toISOString()).toBe('2027-08-16T13:30:00.000Z')
    expect(istanteLocale('2027-08-20', '19:30', 'America/Merida').toISOString()).toBe('2027-08-21T01:30:00.000Z')
  })

  it('giorno del viaggio secondo la data locale del paese', () => {
    expect(giornoDiViaggio(new Date('2027-08-10T12:00:00Z'), IMP)).toBe('prima')
    // 16 agosto 23:30 a New York = 17 agosto 03:30 UTC: è ancora il giorno 2.
    expect(giornoDiViaggio(new Date('2027-08-17T03:30:00Z'), IMP)).toEqual({ paese: 'ny', giorno: 2 })
    expect(giornoDiViaggio(new Date('2027-08-19T16:00:00Z'), IMP)).toEqual({ paese: 'mx', giorno: 1 })
    expect(giornoDiViaggio(new Date('2027-09-10T12:00:00Z'), IMP)).toBe('dopo')
  })

  it('ordine Messico → New York: l\'ultima sera in Messico resta Messico anche se a New York è già il giorno dopo', () => {
    const imp = { dataInizio: '2027-08-15', ordine: 'mx-ny' as const }
    expect(giornoDiViaggio(new Date('2027-08-25T04:30:00Z'), imp)).toEqual({ paese: 'mx', giorno: 10 }) // 23:30 a Cancún
    expect(giornoDiViaggio(new Date('2027-08-25T14:00:00Z'), imp)).toEqual({ paese: 'ny', giorno: 1 })
  })

  it('prossima tappa: la prima non ancora passata di oggi, poi di domani', () => {
    const voci = [v('a', 'ny', 2, 'mattina'), v('b', 'ny', 2, 'sera'), v('c', 'ny', 2, 'pomeriggio'), v('d', 'ny', 3, 'mattina')]
    // 16 agosto, 12:00 a New York: la mattina vale fino all'inizio del pomeriggio, quindi è ancora "a".
    expect(prossimaTappa(voci, IMP, new Date('2027-08-16T16:00:00Z'))?.voce.id).toBe('a')
    // 16 agosto, 15:00 a NY → il pomeriggio è in corso: "c"
    expect(prossimaTappa(voci, IMP, new Date('2027-08-16T19:00:00Z'))?.voce.id).toBe('c')
    // 16 agosto, 23:00 a NY → domani mattina: "d"
    const p = prossimaTappa(voci, IMP, new Date('2027-08-17T03:00:00Z'))
    expect(p?.voce.id).toBe('d')
    expect(p?.inizio.toISOString()).toBe('2027-08-17T13:30:00.000Z')
  })

  it('nessuna tappa rimasta → null', () => {
    expect(prossimaTappa([v('a', 'ny', 1, 'mattina')], IMP, new Date('2027-08-20T12:00:00Z'))).toBeNull()
  })
})
