import { describe, expect, it } from 'vitest'
import { PAROLE, paeseDelGiorno, parolaDelGiorno } from './parole'

const IMP = { dataInizio: '2027-08-15', ordine: 'ny-mx' as const }

describe('parola del giorno', () => {
  it('ci sono parole per tutte e tre le lingue, con id unici', () => {
    expect(new Set(PAROLE.map((p) => p.lingua))).toEqual(new Set(['en', 'es', 'yua']))
    expect(new Set(PAROLE.map((p) => p.id)).size).toBe(PAROLE.length)
  })

  it('il paese del giorno segue l\'itinerario; prima e dopo il viaggio si alterna', () => {
    expect(paeseDelGiorno('2027-08-15', IMP)).toBe('ny')
    expect(paeseDelGiorno('2027-08-18', IMP)).toBe('ny')
    expect(paeseDelGiorno('2027-08-19', IMP)).toBe('mx')
    expect(paeseDelGiorno('2027-08-28', IMP)).toBe('mx')
    expect(paeseDelGiorno('2027-08-15', { ...IMP, ordine: 'mx-ny' })).toBe('mx')
    expect(new Set([paeseDelGiorno('2027-03-01', IMP), paeseDelGiorno('2027-03-02', IMP)])).toEqual(new Set(['ny', 'mx']))
  })

  it('a New York slang inglese, in Messico spagnolo o maya; stessa data → stessa parola, giorni vicini → parole diverse', () => {
    expect(parolaDelGiorno('2027-08-16', IMP).lingua).toBe('en')
    expect(['es', 'yua']).toContain(parolaDelGiorno('2027-08-20', IMP).lingua)
    expect(parolaDelGiorno('2027-08-20', IMP).id).toBe(parolaDelGiorno('2027-08-20', IMP).id)
    expect(parolaDelGiorno('2027-08-20', IMP).id).not.toBe(parolaDelGiorno('2027-08-21', IMP).id)
  })
})
