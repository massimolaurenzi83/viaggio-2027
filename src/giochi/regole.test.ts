import { describe, expect, it } from 'vitest'
import { distanzaMetri, linee, mescolaCartella, PUNTI, traguardi, VICINO_METRI } from './regole'

describe('passaporto', () => {
  it('distanza in metri tra due punti', () => {
    const empire = { lat: 40.7484, lng: -73.9857 }
    const tsq = { lat: 40.758, lng: -73.9855 }
    expect(Math.round(distanzaMetri(empire, tsq) / 10) * 10).toBe(1070)
    expect(distanzaMetri(empire, empire)).toBe(0)
    expect(VICINO_METRI).toBe(500)
  })

  it('traguardi: cenote, archeologo, newyorkese, buongustaio, primo timbro', () => {
    const t = traguardi(['cenote-ik-kil', 'cenote-zaci', 'gran-cenote', 'cenote-suytun', 'chichen-itza', 'coba'])
    const per = Object.fromEntries(t.map((x) => [x.id, x]))
    expect(per.primo.fatto).toBe(true)
    expect(per.cenote).toMatchObject({ progresso: 4, totale: 5, fatto: false })
    expect(per.maya).toMatchObject({ progresso: 2, totale: 3, fatto: false })
    expect(traguardi([...['cenote-ik-kil', 'cenote-zaci', 'gran-cenote', 'cenote-suytun', 'cenote-homun']]).find((x) => x.id === 'cenote')!.fatto).toBe(true)
    expect(traguardi([]).every((x) => !x.fatto && x.progresso === 0)).toBe(true)
  })

  it('i punti sono quelli del database', () => {
    expect(PUNTI).toEqual({ timbro: 10, quiz: 5, sfida: 15, cuore: 2, parola: 10, linea: 50 })
  })
})

describe('bingo', () => {
  const tutte = Array.from({ length: 40 }, (_, i) => `c${i}`)

  it('la cartella: 25 caselle diverse, sempre uguale per la stessa persona, diversa tra persone', () => {
    const a = mescolaCartella(tutte, 'aurora-id')
    expect(a).toHaveLength(25)
    expect(new Set(a).size).toBe(25)
    expect(mescolaCartella(tutte, 'aurora-id')).toEqual(a)
    expect(mescolaCartella(tutte, 'biagio-id')).not.toEqual(a)
  })

  it('linee complete: righe, colonne e diagonali', () => {
    expect(linee([0, 1, 2, 3])).toEqual([])
    expect(linee([0, 1, 2, 3, 4])).toEqual([[0, 1, 2, 3, 4]])
    expect(linee([4, 8, 12, 16, 20, 9, 14, 19])).toEqual([[4, 8, 12, 16, 20]])
    expect(linee([2, 7, 12, 17, 22])).toEqual([[2, 7, 12, 17, 22]])
  })
})
