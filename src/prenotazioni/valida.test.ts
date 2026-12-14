import { describe, expect, it } from 'vitest'
import { codiceVolo, data, fusoAeroporto, orario, pnr, testo, dopoDi, finestraViaggio } from './valida'

describe('validatori', () => {
  it('PNR: 6 lettere o cifre, in maiuscolo', () => {
    expect(pnr('abc12d')).toEqual({ valore: 'ABC12D' })
    expect(pnr(' ABC 12D ')).toEqual({ valore: 'ABC12D' })
    expect(pnr('ABC12').errore).toMatch(/6 caratteri/)
  })

  it('codice volo: 2 caratteri della compagnia + 1-4 cifre', () => {
    expect(codiceVolo('AZ 610')).toEqual({ valore: 'AZ610' })
    expect(codiceVolo('az610')).toEqual({ valore: 'AZ610' })
    expect(codiceVolo('B6123')).toEqual({ valore: 'B6123' })
    expect(codiceVolo('123').errore).toBeDefined()
    expect(codiceVolo('AZ12345').errore).toBeDefined()
  })

  it('orario HH:MM', () => {
    expect(orario('9:05')).toEqual({ valore: '09:05' })
    expect(orario('9.05')).toEqual({ valore: '09:05' })
    expect(orario('25:00').errore).toBeDefined()
    expect(orario('').errore).toBeDefined()
  })

  it('data: fuori dalle date del viaggio è un avviso, non un errore', () => {
    const f = finestraViaggio('2027-08-15')
    expect(data('2027-08-20', f)).toEqual({ valore: '2027-08-20' })
    const fuori = data('2027-09-30', f)
    expect(fuori.valore).toBe('2027-09-30')
    expect(fuori.avviso).toMatch(/fuori dalle date del viaggio/)
    expect(data('', f).errore).toBeDefined()
  })

  it('una data che deve venire dopo un\'altra (check-out dopo il check-in)', () => {
    expect(dopoDi('2027-08-20', '2027-08-18', 'Il check-out')).toEqual({ valore: '2027-08-20' })
    expect(dopoDi('2027-08-17', '2027-08-18', 'Il check-out').errore).toBe('Il check-out deve venire dopo il 18/08/2027')
  })

  it('testo obbligatorio o facoltativo', () => {
    expect(testo('  Hotel Zócalo ')).toEqual({ valore: 'Hotel Zócalo' })
    expect(testo('').errore).toBeDefined()
    expect(testo('', true)).toEqual({ valore: '' })
  })

  it('fuso dall\'aeroporto', () => {
    expect(fusoAeroporto('jfk')).toBe('America/New_York')
    expect(fusoAeroporto('CUN')).toBe('America/Cancun')
    expect(fusoAeroporto('MID')).toBe('America/Merida')
    expect(fusoAeroporto('FCO')).toBe('Europe/Rome')
    expect(fusoAeroporto('XYZ')).toBeUndefined()
  })
})
