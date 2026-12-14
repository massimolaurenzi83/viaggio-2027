import { describe, expect, it, vi } from 'vitest'
import { controllaAllegato, creaApiPrenotazioni } from './prenotazioni'
import { ErroreServer } from './sessione'

type Rpc = (...a: unknown[]) => Promise<{ data: unknown; error: { message: string } | null }>
function client(rpc: ReturnType<typeof vi.fn<Rpc>> = vi.fn<Rpc>(async () => ({ data: 'id-1', error: null }))) {
  const upload = vi.fn(async () => ({ data: { path: 'x' }, error: null }))
  const createSignedUrl = vi.fn(async () => ({ data: { signedUrl: 'https://firmato/1' }, error: null }))
  return { rpc, from: vi.fn(), storage: { from: vi.fn(() => ({ upload, createSignedUrl })) }, upload, createSignedUrl }
}

describe('controllaAllegato', () => {
  it('accetta PDF e immagini fino a 10 MB', () => {
    expect(controllaAllegato({ type: 'application/pdf', size: 2e6 })).toBeNull()
    expect(controllaAllegato({ type: 'image/jpeg', size: 9e6 })).toBeNull()
    expect(controllaAllegato({ type: 'image/png', size: 11 * 1024 * 1024 })).toMatch(/10 MB/)
    expect(controllaAllegato({ type: 'application/zip', size: 100 })).toMatch(/PDF o una foto/)
  })
})

describe('creaApiPrenotazioni', () => {
  it('salva con i nomi dei parametri del database', async () => {
    const c = client()
    const id = await creaApiPrenotazioni(c).salva({ tipo: 'volo', titolo: 'Volo AZ610', dati: { codice: 'AZ610' }, data: '2027-08-15', fuso: 'America/New_York' })
    expect(id).toBe('id-1')
    expect(c.rpc).toHaveBeenCalledWith('salva_prenotazione', {
      p_id: null, p_tipo: 'volo', p_titolo: 'Volo AZ610', p_dati: { codice: 'AZ610' }, p_data: '2027-08-15',
      p_fuso: 'America/New_York', p_slug: null, p_allegato: null,
    })
  })

  it('carica l\'allegato in una cartella a caso e dà un link firmato', async () => {
    const c = client()
    const api = creaApiPrenotazioni(c)
    const percorso = await api.caricaAllegato(new File(['x'], 'conferma volo.pdf', { type: 'application/pdf' }))
    expect(percorso).toMatch(/^[0-9a-f-]{36}\/conferma-volo\.pdf$/)
    expect(c.storage.from).toHaveBeenCalledWith('allegati')
    expect(await api.linkAllegato(percorso)).toBe('https://firmato/1')
  })

  it('errori del server → ErroreServer', async () => {
    const c = client(vi.fn<Rpc>(async () => ({ data: null, error: { message: 'boom' } })))
    await expect(creaApiPrenotazioni(c).togli('x')).rejects.toBeInstanceOf(ErroreServer)
  })
})
