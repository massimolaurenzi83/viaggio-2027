import { describe, expect, it, vi } from 'vitest'
import { creaCoda, type Deposito } from './coda'

function memoria(): Deposito & { dati: Map<string, Blob> } {
  const dati = new Map<string, Blob>()
  return { dati, metti: async (id, b) => { dati.set(id, b) }, tutti: async () => [...dati.entries()].map(([id, blob]) => ({ id, blob })), togli: async (id) => { dati.delete(id) } }
}
const api = () => ({ segnaOriginale: vi.fn(async () => {}) })

describe('coda degli originali per l\'HP', () => {
  it('invia, segna come arrivato e toglie dalla coda; senza doppioni', async () => {
    const d = memoria()
    const invia = vi.fn(async () => new Response('ok', { status: 201 }))
    const c = creaCoda({ deposito: d, indirizzo: 'https://hp.esempio', token: async () => 't0k', invia })
    await c.accoda('f1', new Blob(['x'], { type: 'image/jpeg' }))
    await c.accoda('f2', new Blob(['y'], { type: 'image/jpeg' }))
    const a = api()
    await Promise.all([c.invia(a), c.invia(a)])
    expect(invia).toHaveBeenCalledTimes(2)
    expect(invia).toHaveBeenCalledWith('https://hp.esempio/originali/f1', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer t0k' }) }))
    expect(a.segnaOriginale).toHaveBeenCalledWith('f1')
    expect(d.dati.size).toBe(0)
  })

  it('HP spento: si ferma al primo errore e la coda resta per la prossima volta', async () => {
    const d = memoria()
    const invia = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    const c = creaCoda({ deposito: d, indirizzo: 'https://hp.esempio', token: async () => 't', invia })
    await c.accoda('f1', new Blob(['x'])); await c.accoda('f2', new Blob(['y']))
    await c.invia(api())
    expect(invia).toHaveBeenCalledTimes(1)
    expect(d.dati.size).toBe(2)
  })

  it('già presente sull\'HP (409): conta come arrivato', async () => {
    const d = memoria()
    const c = creaCoda({ deposito: d, indirizzo: 'https://hp.esempio', token: async () => 't', invia: async () => new Response('', { status: 409 }) })
    await c.accoda('f1', new Blob(['x']))
    const a = api()
    await c.invia(a)
    expect(a.segnaOriginale).toHaveBeenCalledWith('f1')
    expect(d.dati.size).toBe(0)
  })

  it('HP non configurato o senza accesso: non tocca niente', async () => {
    const d = memoria()
    const invia = vi.fn()
    await creaCoda({ deposito: d, indirizzo: '', token: async () => 't', invia }).accoda('f1', new Blob(['x']))
    await creaCoda({ deposito: d, indirizzo: '', token: async () => 't', invia }).invia(api())
    await creaCoda({ deposito: d, indirizzo: 'https://hp', token: async () => null, invia }).invia(api())
    expect(invia).not.toHaveBeenCalled()
  })
})
