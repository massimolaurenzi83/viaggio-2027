import { describe, expect, it } from 'vitest'
import { durataMinuti } from './durata'
import { genera } from './genera'
import type { Luogo } from '../contenuti/tipi'
import type { RigaClassifica } from '../lib/voti'

describe('durataMinuti', () => {
  it.each([
    ['2 ore', 120],
    ['1 ora', 60],
    ['30 min', 30],
    ['1 h 30 – 2 h', 105],
    ['3 – 4 ore', 210],
    ['Mezza giornata', 240],
    ['Giornata intera', 480],
    ['Una colazione o un pranzo', 75],
    ['qualcosa di strano', 120],
  ])('%s → %i minuti', (testo, minuti) => {
    expect(durataMinuti(testo)).toBe(minuti)
  })
})

// Due zone lontane di New York: Midtown (a) e Brooklyn/Coney Island (b).
function luogo(slug: string, lat: number, lng: number, extra: Partial<Luogo> = {}): Luogo {
  return {
    slug, nome: slug.toUpperCase(), paese: 'ny', categoria: 'luogo', zona: 'z', durata: '2 ore', costo: '-',
    descrizione: '', curiosita: '', daSapere: [], consigli: [], posizione: { lat, lng }, mappa: slug,
    aurora: '', etichette: [], foto: [], video: [], fuso: 'America/New_York', ...extra,
  }
}
const riga = (slug: string, punteggio: number, extra: Partial<RigaClassifica> = {}): RigaClassifica => ({
  slug, categoria: 'luogo', punteggio, imperdibili: 0, votanti: 5, jolly: [],
  voti: [{ nome: 'Ciccio', valore: 4 }, { nome: 'Aurora', valore: 5 }, { nome: 'Biagio', valore: 0 }], ...extra,
})

const LUOGHI = [
  luogo('a1', 40.75, -73.98), luogo('a2', 40.76, -73.98), luogo('a3', 40.755, -73.99),
  luogo('b1', 40.57, -73.98), luogo('b2', 40.575, -73.97), luogo('b3', 40.58, -73.975),
  luogo('broadway', 40.759, -73.985, { durata: '3 ore' }),
  luogo('pizza-b', 40.576, -73.972, { categoria: 'cibo' }),
  luogo('lontano', 40.9, -73.7, { durata: 'Giornata intera' }),
]

describe('genera', () => {
  it('raggruppa i luoghi vicini nello stesso giorno', () => {
    const classifica = ['a1', 'a2', 'a3', 'b1', 'b2', 'b3'].map((s, i) => riga(s, 20 - i))
    const { tappe } = genera({ paese: 'ny', giorni: 2, ritmo: 'medio', classifica, luoghi: LUOGHI })
    const giornoDi = (s: string) => tappe.find((t) => t.slug === s)?.giorno
    expect(giornoDi('a1')).toBe(giornoDi('a2'))
    expect(giornoDi('a1')).toBe(giornoDi('a3'))
    expect(giornoDi('b1')).toBe(giornoDi('b2'))
    expect(giornoDi('a1')).not.toBe(giornoDi('b1'))
  })

  it('il ritmo limita le tappe; quelle in più finiscono negli esclusi con il perché', () => {
    const classifica = ['a1', 'a2', 'a3', 'b1', 'b2', 'b3'].map((s, i) => riga(s, 20 - i))
    const { tappe, esclusi } = genera({ paese: 'ny', giorni: 2, ritmo: 'rilassato', classifica, luoghi: LUOGHI })
    expect(tappe.filter((t) => t.giorno === 1).length).toBeLessThanOrEqual(2)
    expect(tappe).toHaveLength(4)
    expect(esclusi.map((e) => e.slug).sort()).toEqual(['a3', 'b3'])
    expect(esclusi[0].perche).toMatch(/ritmo rilassato/)
  })

  it('i jolly entrano sempre, anche con pochi punti', () => {
    const classifica = [riga('a1', 20), riga('a2', 19), riga('lontano', 0, { jolly: ['Aurora'], voti: [] })]
    const { tappe } = genera({ paese: 'ny', giorni: 1, ritmo: 'rilassato', classifica, luoghi: LUOGHI })
    const jolly = tappe.find((t) => t.slug === 'lontano')
    expect(jolly).toBeDefined()
    expect(jolly?.motivo).toBe('Jolly di Aurora')
  })

  it('Broadway va di sera, il resto di giorno', () => {
    const classifica = [riga('broadway', 25), riga('a1', 20), riga('a2', 18)]
    const { tappe } = genera({ paese: 'ny', giorni: 1, ritmo: 'medio', classifica, luoghi: LUOGHI })
    expect(tappe.find((t) => t.slug === 'broadway')?.momento).toBe('sera')
    expect(tappe.find((t) => t.slug === 'a1')?.momento).toBe('mattina')
  })

  it('il cibo votato va nel giorno più vicino, a pranzo', () => {
    const classifica = [...['a1', 'b1'].map((s) => riga(s, 20)), { ...riga('pizza-b', 10), categoria: 'cibo' as const }]
    const { tappe } = genera({ paese: 'ny', giorni: 2, ritmo: 'medio', classifica, luoghi: LUOGHI })
    const pizza = tappe.find((t) => t.slug === 'pizza-b')
    expect(pizza?.giorno).toBe(tappe.find((t) => t.slug === 'b1')?.giorno)
    expect(pizza?.motivo).toMatch(/^A pranzo/)
  })

  it('motivo in chiaro: quanti la vogliono, imperdibili e punti', () => {
    const { tappe } = genera({ paese: 'ny', giorni: 1, ritmo: 'medio', classifica: [riga('a1', 15, { imperdibili: 1 })], luoghi: LUOGHI })
    expect(tappe[0].motivo).toBe("2 su 5 l'hanno votata, 1 imperdibile · 15 punti")
  })

  it('senza voti utili non inventa nulla', () => {
    const r = genera({ paese: 'ny', giorni: 4, ritmo: 'medio', classifica: [riga('a1', 0, { voti: [] })], luoghi: LUOGHI })
    expect(r.tappe).toEqual([])
    expect(r.esclusi).toEqual([])
  })

  it('è deterministico', () => {
    const classifica = ['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'broadway'].map((s, i) => riga(s, 30 - i))
    const x = genera({ paese: 'ny', giorni: 2, ritmo: 'intenso', classifica, luoghi: LUOGHI })
    const y = genera({ paese: 'ny', giorni: 2, ritmo: 'intenso', classifica, luoghi: LUOGHI })
    expect(x).toEqual(y)
  })

  it('in Messico propone le basi in ordine da Cancún verso ovest', () => {
    const mx = (slug: string, lat: number, lng: number) => luogo(slug, lat, lng, { paese: 'mx', fuso: 'America/Cancun' })
    const luoghi = [mx('cancun', 21.13, -86.75), mx('isla', 21.23, -86.73), mx('valla', 20.69, -88.2), mx('chichen', 20.68, -88.57)]
    const classifica = ['chichen', 'valla', 'cancun', 'isla'].map((s, i) => riga(s, 20 - i))
    const { tappe, basi } = genera({ paese: 'mx', giorni: 2, ritmo: 'medio', classifica, luoghi })
    expect(tappe.find((t) => t.slug === 'cancun')?.giorno).toBe(1)
    expect(tappe.find((t) => t.slug === 'chichen')?.giorno).toBe(2)
    expect(basi).toEqual([{ nome: 'Cancún', giorni: [1] }, { nome: 'Valladolid', giorni: [2] }])
  })
})

describe('basiDelMessico', () => {
  it('unisce i giorni consecutivi con la stessa base e salta i giorni vuoti', async () => {
    const { basiDelMessico } = await import('./genera')
    const cancun = { lat: 21.15, lng: -86.85 }
    const valla = { lat: 20.69, lng: -88.2 }
    expect(basiDelMessico([cancun, cancun, null, valla])).toEqual([{ nome: 'Cancún', giorni: [1, 2] }, { nome: 'Valladolid', giorni: [4] }])
  })
})
