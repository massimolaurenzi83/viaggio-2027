import { describe, it, expect } from 'vitest'
import { ELENCO } from './elenco'

const ny = ELENCO.filter((v) => v.paese === 'ny')
const mx = ELENCO.filter((v) => v.paese === 'mx')

describe('ELENCO', () => {
  it('New York: 20 luoghi e 11 cibi', () => {
    expect(ny.filter((v) => v.categoria === 'luogo')).toHaveLength(20)
    expect(ny.filter((v) => v.categoria === 'cibo')).toHaveLength(11)
  })

  it('Messico: 60 voci numerate da 1 a 60 senza buchi', () => {
    expect(mx.map((v) => v.numero)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1))
  })

  it('le sezioni del Messico seguono la checklist', () => {
    const sezioneDi = (n: number) => mx.find((v) => v.numero === n)?.sezione
    const attese: [number, number, string][] = [[1, 7, 'A'], [8, 16, 'B'], [17, 24, 'C'], [25, 37, 'D'], [38, 42, 'E'], [43, 49, 'F'], [50, 60, 'G']]
    for (const [da, a, s] of attese) for (let n = da; n <= a; n++) expect(sezioneDi(n)).toBe(s)
    expect(mx.filter((v) => v.sezione === 'G').every((v) => v.categoria === 'cibo')).toBe(true)
    expect(mx.filter((v) => v.sezione !== 'G').every((v) => v.categoria === 'luogo')).toBe(true)
  })

  it('slug unici e semplici, nessuna voce "???"', () => {
    const slug = ELENCO.map((v) => v.slug)
    expect(new Set(slug).size).toBe(slug.length)
    for (const s of slug) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(ELENCO.some((v) => v.nome.includes('???'))).toBe(false)
  })
})
