import { afterEach, describe, expect, it, vi } from 'vitest'
import { ErroreFoto, riduciFoto } from './immagini'

afterEach(() => vi.unstubAllGlobals())

describe('riduzione delle foto', () => {
  it('se il telefono non riesce a ridurre: JPEG piccolo va com\'è, HEIC o file enormi danno un errore chiaro', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn(async () => { throw new Error('memoria') }))
    const piccolo = new Blob(['x'], { type: 'image/jpeg' })
    expect(await riduciFoto(piccolo)).toBe(piccolo)
    await expect(riduciFoto(new Blob(['x'], { type: 'image/heic' }))).rejects.toBeInstanceOf(ErroreFoto)
    await expect(riduciFoto(new Blob([new Uint8Array(6 * 1024 * 1024)], { type: 'image/jpeg' }))).rejects.toBeInstanceOf(ErroreFoto)
  })

  it('libera la memoria dell\'immagine decodificata', async () => {
    const close = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 4000, height: 3000, close })))
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({ drawImage: vi.fn() })) as never
    HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) { cb(new Blob(['r'], { type: 'image/jpeg' })) }
    const r = await riduciFoto(new Blob(['x'], { type: 'image/jpeg' }))
    expect(r.type).toBe('image/jpeg')
    expect(close).toHaveBeenCalled()
  })
})
