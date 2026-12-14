import { describe, expect, it, vi } from 'vitest'
import { creaApiGiochi, type ClientGiochi } from './giochi'

function client(rpcErrore: string | null = null) {
  const remove = vi.fn(async (_percorsi: string[]) => ({ data: [], error: null }))
  const c = {
    rpc: vi.fn(async () => ({ data: rpcErrore ? null : 'id-nuova', error: rpcErrore ? { message: rpcErrore } : null })),
    from: vi.fn(),
    storage: { from: () => ({ upload: vi.fn(async () => ({ data: {}, error: null })), remove, createSignedUrl: vi.fn() }) },
  }
  return { c: c as unknown as ClientGiochi, remove }
}

describe('sfida fotografica', () => {
  it('sostituendo la foto, la vecchia si toglie da Storage', async () => {
    const { c, remove } = client()
    expect(await creaApiGiochi(c).inviaSfida('chichen-itza', new Blob(['x']), 'chichen-itza/vecchia.jpg')).toBe('id-nuova')
    expect(remove).toHaveBeenCalledWith(['chichen-itza/vecchia.jpg'])
  })

  it('se la registrazione fallisce, la foto appena caricata si toglie e la vecchia resta', async () => {
    const { c, remove } = client('luogo inesistente')
    await expect(creaApiGiochi(c).inviaSfida('x', new Blob(['x']), 'x/vecchia.jpg')).rejects.toThrow()
    expect(remove).toHaveBeenCalledTimes(1)
    expect(remove.mock.calls[0][0][0]).toMatch(/^x\/.+\.jpg$/)
    expect(remove.mock.calls[0][0][0]).not.toBe('x/vecchia.jpg')
  })
})
