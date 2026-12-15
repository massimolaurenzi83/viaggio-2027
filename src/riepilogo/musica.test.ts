import { describe, expect, it } from 'vitest'
import type { Diapositiva } from './diapositive'
import { vi } from 'vitest'
import { brani, curvaVolumi, momentoCambio, programma, valoreA } from './musica'

const d = (durata: number, paese?: 'ny' | 'mx'): Diapositiva => ({ tipo: paese ? 'foto' : 'numero', titolo: 'x', durata, paese })

describe('musica del filmato', () => {
  it('prima il brano del paese visitato per primo', () => {
    expect(brani('ny-mx').map((b) => b.paese)).toEqual(['ny', 'mx'])
    expect(brani('mx-ny').map((b) => b.paese)).toEqual(['mx', 'ny'])
    expect(brani('ny-mx')[0].file).toMatch(/new-york\.mp3$/)
    expect(brani('ny-mx')[1].file).toMatch(/messico\.mp3$/)
  })

  it('il cambio di musica arriva con la prima foto del secondo paese', () => {
    const lista = [d(4000), d(5000), d(3500, 'ny'), d(3500, 'ny'), d(3500, 'mx'), d(4000)]
    expect(momentoCambio(lista, 'ny-mx')).toBe(16000)
  })

  it('senza foto del secondo paese il cambio è a metà filmato', () => {
    expect(momentoCambio([d(4000), d(6000)], 'ny-mx')).toBe(5000)
  })

  it('dissolvenza: entra in 1 s, si incrocia in 3 s attorno al cambio, sfuma alla fine in 2 s', () => {
    const c = curvaVolumi(20000, 60000)
    expect(valoreA(c.primo, 0)).toBe(0)
    expect(valoreA(c.primo, 1000)).toBe(1)
    expect(valoreA(c.secondo, 1000)).toBe(0)
    expect(valoreA(c.primo, 20000)).toBeCloseTo(0.5)
    expect(valoreA(c.secondo, 20000)).toBeCloseTo(0.5)
    expect(valoreA(c.primo, 21500)).toBe(0)
    expect(valoreA(c.secondo, 21500)).toBe(1)
    expect(valoreA(c.secondo, 58000)).toBe(1)
    expect(valoreA(c.secondo, 60000)).toBe(0)
    expect(valoreA(c.secondo, 70000)).toBe(0)
  })

  it('programma i volumi sul clock audio partendo da metà filmato', () => {
    const p = { cancelScheduledValues: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() }
    const c = curvaVolumi(20000, 60000)
    programma(p, c.secondo, 100, 20000) // ora del contesto audio 100 s, filmato a 20 s
    expect(p.cancelScheduledValues).toHaveBeenCalledWith(100)
    expect(p.setValueAtTime).toHaveBeenCalledWith(expect.closeTo(0.5), 100)
    // restano solo i punti futuri: 21,5 s → 1,5 s dopo, ecc.
    expect(p.linearRampToValueAtTime.mock.calls).toEqual([[1, 101.5], [1, 138], [0, 140]])
  })
})
