import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registraVideo } from './video'

const musica = vi.hoisted(() => ({ ferma: vi.fn(), avvia: vi.fn() }))
vi.mock('./musica', async (orig) => ({ ...(await orig<typeof import('./musica')>()), avviaBrani: musica.avvia }))
import type { Diapositiva } from './diapositive'

const LISTA: Diapositiva[] = [{ tipo: 'apertura', titolo: 'Il nostro viaggio', durata: 1000 }, { tipo: 'chiusura', titolo: 'Fine', durata: 1000 }]
let fermato = 0
let tempo = 0

let flusso: unknown
class RegistratoreFinto {
  constructor(s: unknown) { flusso = s }
  static isTypeSupported = () => true
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  start() {}
  stop() { fermato++; this.ondataavailable?.({ data: new Blob(['v']) }); this.onstop?.() }
}

beforeEach(() => {
  fermato = 0; tempo = 0
  vi.stubGlobal('MediaRecorder', RegistratoreFinto)
  HTMLCanvasElement.prototype.captureStream = vi.fn(() => ({})) as never
  HTMLCanvasElement.prototype.getContext = vi.fn(() => new Proxy({}, { get: (_o, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true })) as never
  vi.spyOn(performance, 'now').mockImplementation(() => tempo)
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => setTimeout(() => { tempo += 100; f(tempo) }, 1))
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); Object.defineProperty(document, 'hidden', { configurable: true, value: false }) })

describe('registrazione del video', () => {
  it('se l\'app va in background a metà, si ferma con un messaggio chiaro invece di dare un video monco', async () => {
    const p = registraVideo(LISTA, {}, () => {})
    await new Promise((r) => setTimeout(r, 5))
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await expect(p).rejects.toThrow(/aperta/)
    expect(fermato).toBe(1)
  })

  it('si può annullare: si ferma il registratore', async () => {
    const ac = new AbortController()
    const p = registraVideo(LISTA, {}, () => {}, ac.signal)
    await new Promise((r) => setTimeout(r, 5))
    ac.abort()
    await expect(p).rejects.toMatchObject({ name: 'AbortError' })
    expect(fermato).toBe(1)
  })

  it('arriva in fondo e restituisce il video', async () => {
    const b = await registraVideo(LISTA, {}, () => {})
    expect(b.size).toBeGreaterThan(0)
  })

  it('con la musica il video ha anche l\'audio: i due brani suonano nella registrazione e si fermano alla fine', async () => {
    vi.stubGlobal('MediaStream', class { constructor(public tracce: unknown[]) {} })
    HTMLCanvasElement.prototype.captureStream = vi.fn(() => ({ getVideoTracks: () => ['video'] })) as never
    const destinazione = { stream: { getAudioTracks: () => ['audio'] } }
    const ctx = { createMediaStreamDestination: () => destinazione }
    musica.avvia.mockResolvedValueOnce({ ferma: musica.ferma, sposta: vi.fn() })
    await registraVideo(LISTA, {}, () => {}, undefined, { ctx: ctx as unknown as AudioContext, ordine: 'mx-ny', cambio: 1000 })
    expect(musica.avvia).toHaveBeenCalledWith(ctx, 'mx-ny', 1000, 2000, 0, destinazione)
    expect((flusso as { tracce: unknown[] }).tracce).toEqual(['video', 'audio'])
    expect(musica.ferma).toHaveBeenCalled()
  })

  it('se i brani non si caricano il video si fa lo stesso, muto', async () => {
    musica.avvia.mockRejectedValueOnce(new Error('rete'))
    const ctx = { createMediaStreamDestination: () => ({ stream: { getAudioTracks: () => [] } }) }
    const b = await registraVideo(LISTA, {}, () => {}, undefined, { ctx: ctx as unknown as AudioContext, ordine: 'ny-mx', cambio: 1000 })
    expect(b.size).toBeGreaterThan(0)
  })
})
