import { describe, expect, it } from 'vitest'
import { giornoDellaFoto } from './giorno'

const IMP = { dataInizio: '2027-08-15', ordine: 'ny-mx' as const }

describe('giorno della foto', () => {
  it('ricava paese e giorno dalla data locale dello scatto', () => {
    // 16 agosto, ore 23 a New York = 17 agosto 03:00 UTC: è ancora il giorno 2 di New York.
    expect(giornoDellaFoto(new Date('2027-08-17T03:00:00Z'), IMP)).toEqual({ paese: 'ny', giorno: 2 })
    expect(giornoDellaFoto(new Date('2027-08-19T18:00:00Z'), IMP)).toEqual({ paese: 'mx', giorno: 1 })
    expect(giornoDellaFoto(new Date('2027-08-28T20:00:00Z'), IMP)).toEqual({ paese: 'mx', giorno: 10 })
  })

  it('ordine Messico → New York: foto delle 23:30 dell\'ultima sera in Messico → Messico giorno 10', () => {
    expect(giornoDellaFoto(new Date('2027-08-25T04:30:00Z'), { dataInizio: '2027-08-15', ordine: 'mx-ny' })).toEqual({ paese: 'mx', giorno: 10 })
  })

  it('foto fuori dal viaggio o senza data → nessun giorno (finisce in "Altre")', () => {
    expect(giornoDellaFoto(new Date('2027-03-01T12:00:00Z'), IMP)).toBeNull()
    expect(giornoDellaFoto(new Date('invalid'), IMP)).toBeNull()
    expect(giornoDellaFoto(new Date('2027-08-16T12:00:00Z'), null)).toBeNull()
  })
})
