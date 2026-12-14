import { describe, it, expect, vi } from 'vitest'
import {
  accediConCodice, caricaPartecipante, ErroreCodice, ErroreServer, ErroreTroppiTentativi, type ClientSessione,
} from './sessione'

const CICCIO = { id: 'p1', nome: 'Ciccio', colore: '#FF4FA0', is_admin: true }

function clientFinto({ sessione = true, rpc = vi.fn() }: { sessione?: boolean; rpc?: ReturnType<typeof vi.fn> } = {}) {
  let attiva = sessione
  const client = {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: attiva ? { user: { id: 'u1' } } : null }, error: null })),
      signInAnonymously: vi.fn(async () => { attiva = true; return { data: {}, error: null } }),
    },
    rpc,
  }
  return client as typeof client & ClientSessione
}

describe('accediConCodice', () => {
  it('crea la sessione anonima se manca e restituisce il partecipante', async () => {
    const c = clientFinto({ sessione: false, rpc: vi.fn(async () => ({ data: [CICCIO], error: null })) })
    const p = await accediConCodice(c, 'k7m2-qx9p')
    expect(c.auth.signInAnonymously).toHaveBeenCalledOnce()
    expect(c.rpc).toHaveBeenCalledWith('redeem_invite', { codice: 'K7M2QX9P' })
    expect(p).toEqual({ id: 'p1', nome: 'Ciccio', colore: '#FF4FA0', isAdmin: true, avatar: null, preferenze: {}, trailerVisto: false })
  })

  it('con zero righe lancia ErroreCodice', async () => {
    const c = clientFinto({ rpc: vi.fn(async () => ({ data: [], error: null })) })
    await expect(accediConCodice(c, 'K7M2QX9P')).rejects.toBeInstanceOf(ErroreCodice)
  })

  it('con input non valido lancia ErroreCodice senza chiamare la rete', async () => {
    const c = clientFinto()
    await expect(accediConCodice(c, 'ciao')).rejects.toBeInstanceOf(ErroreCodice)
    expect(c.rpc).not.toHaveBeenCalled()
    expect(c.auth.getSession).not.toHaveBeenCalled()
  })

  it("con errore 'troppi tentativi' lancia ErroreTroppiTentativi", async () => {
    const c = clientFinto({ rpc: vi.fn(async () => ({ data: null, error: { message: 'troppi tentativi' } })) })
    await expect(accediConCodice(c, 'K7M2QX9P')).rejects.toBeInstanceOf(ErroreTroppiTentativi)
  })

  it('con TypeError di fetch lancia ErroreServer', async () => {
    const c = clientFinto({ rpc: vi.fn(async () => { throw new TypeError('Failed to fetch') }) })
    await expect(accediConCodice(c, 'K7M2QX9P')).rejects.toBeInstanceOf(ErroreServer)
  })

  it('con errore di rete restituito da supabase-js lancia ErroreServer', async () => {
    const c = clientFinto({ rpc: vi.fn(async () => ({ data: null, error: { message: 'TypeError: Failed to fetch' } })) })
    await expect(accediConCodice(c, 'K7M2QX9P')).rejects.toBeInstanceOf(ErroreServer)
  })
})

describe('caricaPartecipante', () => {
  it('senza sessione restituisce null senza rpc', async () => {
    const c = clientFinto({ sessione: false })
    expect(await caricaPartecipante(c)).toBeNull()
    expect(c.rpc).not.toHaveBeenCalled()
  })

  it('con chi_sono vuoto restituisce null (link revocato)', async () => {
    const c = clientFinto({ rpc: vi.fn(async () => ({ data: [], error: null })) })
    expect(await caricaPartecipante(c)).toBeNull()
  })

  it('mappa is_admin in isAdmin', async () => {
    const c = clientFinto({ rpc: vi.fn(async () => ({ data: [CICCIO], error: null })) })
    expect(await caricaPartecipante(c)).toEqual({
      id: 'p1', nome: 'Ciccio', colore: '#FF4FA0', isAdmin: true, avatar: null, preferenze: {}, trailerVisto: false,
    })
    expect(c.rpc).toHaveBeenCalledWith('chi_sono')
  })

  it('mappa anche il profilo (avatar, preferenze, trailer visto)', async () => {
    const riga = { ...CICCIO, avatar: 'camera', preferenze: { audioguida: 'express' }, trailer_visto: true }
    const c = clientFinto({ rpc: vi.fn(async () => ({ data: [riga], error: null })) })
    expect(await caricaPartecipante(c)).toMatchObject({ avatar: 'camera', preferenze: { audioguida: 'express' }, trailerVisto: true })
  })

  it('se il rinnovo della sessione fallisce per la rete lancia ErroreServer, non null', async () => {
    const c = clientFinto()
    c.auth.getSession.mockResolvedValueOnce({ data: { session: null }, error: { message: 'Failed to fetch' } } as never)
    await expect(caricaPartecipante(c)).rejects.toBeInstanceOf(ErroreServer)
  })

  it('con server irraggiungibile lancia ErroreServer', async () => {
    const c = clientFinto({ rpc: vi.fn(async () => { throw new TypeError('Load failed') }) })
    await expect(caricaPartecipante(c)).rejects.toBeInstanceOf(ErroreServer)
  })
})
