import { describe, expect, it, vi } from 'vitest'
import { attivaAggiornamenti } from './aggiornamenti'

function ambiente({ controllore = true, ora = 0 } = {}) {
  const sw = Object.assign(new EventTarget(), {
    controller: controllore ? {} : null,
    getRegistration: vi.fn(async () => ({ update: aggiorna })),
  })
  const aggiorna = vi.fn(async () => {})
  const doc = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState })
  const tempo = { ora }
  const ricarica = vi.fn()
  attivaAggiornamenti({ sw: sw as never, doc: doc as never, ricarica, adesso: () => tempo.ora })
  const torna = () => { doc.visibilityState = 'hidden'; doc.dispatchEvent(new Event('visibilitychange')); doc.visibilityState = 'visible'; doc.dispatchEvent(new Event('visibilitychange')) }
  return { sw, doc, tempo, ricarica, aggiorna, torna }
}

describe('aggiornamento automatico dell\'app', () => {
  it('versione nuova nei primi 10 secondi: si ricarica subito, una volta sola', () => {
    const a = ambiente()
    a.tempo.ora = 6000
    a.sw.dispatchEvent(new Event('controllerchange'))
    a.sw.dispatchEvent(new Event('controllerchange'))
    expect(a.ricarica).toHaveBeenCalledTimes(1)
  })

  it('versione nuova mentre si usa l\'app: aspetta il ritorno dallo sfondo per non interrompere', () => {
    const a = ambiente()
    a.tempo.ora = 60_000
    a.sw.dispatchEvent(new Event('controllerchange'))
    expect(a.ricarica).not.toHaveBeenCalled()
    a.torna()
    expect(a.ricarica).toHaveBeenCalledTimes(1)
  })

  it('primissima apertura (nessuna versione installata prima): non ricarica, il link d\'invito non si interrompe', () => {
    const a = ambiente({ controllore: false })
    a.sw.dispatchEvent(new Event('controllerchange'))
    a.torna()
    expect(a.ricarica).not.toHaveBeenCalled()
  })

  it('tornando dallo sfondo controlla se c\'è una versione nuova', async () => {
    const a = ambiente()
    a.torna()
    await vi.waitFor(() => expect(a.aggiorna).toHaveBeenCalled())
  })

  it('senza service worker (browser vecchio, test) non fa niente', () => {
    expect(() => attivaAggiornamenti({ sw: undefined, doc: document, ricarica: vi.fn(), adesso: () => 0 })).not.toThrow()
  })
})
