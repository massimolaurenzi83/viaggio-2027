import { afterEach, describe, expect, it, vi } from 'vitest'
import { contaPronti, scaricaAudio } from './offline'

function cacheFinta(gia: string[] = []) {
  const dentro = new Set(gia)
  const cache = {
    match: vi.fn(async (u: string) => (dentro.has(u) ? new Response('x') : undefined)),
    put: vi.fn(async (u: string) => { dentro.add(u) }),
  }
  vi.stubGlobal('caches', { open: vi.fn(async () => cache) })
  return { cache, dentro }
}
afterEach(() => vi.unstubAllGlobals())

describe('audioguide offline', () => {
  it('conta i file già pronti', async () => {
    cacheFinta(['/a.mp3'])
    expect(await contaPronti(['/a.mp3', '/b.mp3'])).toBe(1)
  })

  it('scarica solo quelli mancanti e la percentuale tiene conto di quelli già presenti', async () => {
    const { cache } = cacheFinta(['/a.mp3'])
    vi.stubGlobal('fetch', vi.fn(async () => new Response('mp3', { status: 200 })))
    const avanzamento: number[] = []
    const esito = await scaricaAudio(['/a.mp3', '/b.mp3', '/c.mp3'], (n) => avanzamento.push(n))
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(cache.put).toHaveBeenCalledTimes(2)
    expect(avanzamento).toEqual([1, 2, 3])
    expect(esito).toEqual({ pronti: 3, falliti: 0 })
  })

  it('un file che non arriva non blocca gli altri', async () => {
    cacheFinta()
    vi.stubGlobal('fetch', vi.fn(async (u: string) => (u === '/b.mp3' ? new Response('', { status: 404 }) : new Response('mp3'))))
    expect(await scaricaAudio(['/a.mp3', '/b.mp3', '/c.mp3'], () => {})).toEqual({ pronti: 2, falliti: 1 })
  })

  it('senza Cache API: nessun crash, tutto fallito', async () => {
    vi.stubGlobal('caches', undefined)
    expect(await contaPronti(['/a.mp3'])).toBe(0)
    expect(await scaricaAudio(['/a.mp3'], () => {})).toEqual({ pronti: 0, falliti: 1 })
  })
})
