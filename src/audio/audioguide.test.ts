import { describe, expect, it } from 'vitest'
import { frasi, fraseCorrente, minuti } from './audioguide'

describe('audioguide', () => {
  it('divide il testo in frasi', () => {
    expect(frasi('Benvenuti a Chichén Itzá. Guardate la piramide! Sentite l\'eco? "Quetzal", dicono.'))
      .toEqual(['Benvenuti a Chichén Itzá.', 'Guardate la piramide!', 'Sentite l\'eco?', '"Quetzal", dicono.'])
  })

  it('stima la frase in corso dai caratteri', () => {
    const f = ['aaaa.', 'bbbbbbbbbb.', 'cccc.']
    expect(fraseCorrente(f, 0, 21)).toBe(0)
    expect(fraseCorrente(f, 6, 21)).toBe(1)
    expect(fraseCorrente(f, 20, 21)).toBe(2)
    expect(fraseCorrente(f, 99, 21)).toBe(2)
    expect(fraseCorrente([], 5, 10)).toBe(0)
  })

  it('minuti:secondi', () => {
    expect(minuti(0)).toBe('0:00')
    expect(minuti(95.4)).toBe('1:35')
  })
})
