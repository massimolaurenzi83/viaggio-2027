// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { aBase64Url, creaGestore, daBase64Url, type Dipendenze } from '../supabase/functions/impronta/index'

const ORIGINE = 'https://massimolaurenzi83.github.io'
const CICCIO = { id: 'p-ciccio', nome: 'Ciccio' }

function finte(stato: { collegato?: boolean; sfida?: string | null; credenziale?: boolean; verificata?: boolean } = {}) {
  const { collegato = true, sfida = 'sfida-1', credenziale = true, verificata = true } = stato
  const rpc = vi.fn(async (f: string, _a: Record<string, unknown>) => {
    const dati: Record<string, unknown> = {
      pk_chi: collegato ? [CICCIO] : [],
      pk_credenziali: [{ id: 'vecchia', trasporti: ['internal'] }],
      pk_sfida: null,
      pk_prendi_sfida: sfida,
      pk_salva: null,
      pk_trova: credenziale ? [{ partecipante: CICCIO.id, chiave: aBase64Url(new Uint8Array([1, 2, 3])), contatore: 4, trasporti: null }] : [],
      pk_accedi: [CICCIO],
    }
    return { data: dati[f], error: null }
  })
  const webauthn = {
    generateRegistrationOptions: vi.fn(async (o: Record<string, unknown>) => ({ challenge: 'nuova-sfida', ...o })),
    verifyRegistrationResponse: vi.fn(async () => ({
      verified: verificata,
      registrationInfo: { credential: { id: 'cred-nuova', publicKey: new Uint8Array([9, 8, 7]), counter: 0, transports: ['internal'] } },
    })),
    generateAuthenticationOptions: vi.fn(async (o: Record<string, unknown>) => ({ challenge: 'sfida-accesso', ...o })),
    verifyAuthenticationResponse: vi.fn(async () => ({ verified: verificata, authenticationInfo: { newCounter: 5 } })),
  }
  const d: Dipendenze = { rpc, utente: async (t) => (t === 'tok' ? 'uid-1' : null), webauthn }
  return { gestore: creaGestore(d), rpc, webauthn }
}

const chiedi = (gestore: (r: Request) => Promise<Response>, corpo: unknown, { origine = ORIGINE, token = 'tok' } = {}) =>
  gestore(new Request('https://x.supabase.co/functions/v1/impronta', {
    method: 'POST', headers: { Origin: origine, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
  }))

describe('funzione impronta', () => {
  it('risponde al controllo CORS del browser solo per il sito dell\'app', async () => {
    const { gestore } = finte()
    const r = await gestore(new Request('https://x/f', { method: 'OPTIONS', headers: { Origin: ORIGINE } }))
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe(ORIGINE)
    expect((await chiedi(gestore, { azione: 'opzioni-accesso' }, { origine: 'https://cattivo.example' })).status).toBe(403)
  })

  it('senza un token valido: 401', async () => {
    const { gestore } = finte()
    expect((await chiedi(gestore, { azione: 'opzioni-accesso' }, { token: 'falso' })).status).toBe(401)
  })

  it('opzioni per creare la passkey: solo da un telefono collegato, col nome della persona, senza ripetere quelle già fatte', async () => {
    const { gestore, rpc, webauthn } = finte()
    const r = await chiedi(gestore, { azione: 'opzioni-registrazione' })
    expect(r.status).toBe(200)
    expect(webauthn.generateRegistrationOptions).toHaveBeenCalledWith(expect.objectContaining({
      rpID: 'massimolaurenzi83.github.io', userName: 'Ciccio',
      excludeCredentials: [{ id: 'vecchia', transports: ['internal'] }],
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    }))
    expect(rpc).toHaveBeenCalledWith('pk_sfida', { p_uid: 'uid-1', p_sfida: 'nuova-sfida' })
    const { gestore: g2 } = finte({ collegato: false })
    expect((await chiedi(g2, { azione: 'opzioni-registrazione' })).status).toBe(403)
  })

  it('registra: verifica con la sfida salvata e salva la chiave', async () => {
    const { gestore, rpc, webauthn } = finte()
    const r = await chiedi(gestore, { azione: 'registra', risposta: { id: 'cred-nuova' } })
    expect(r.status).toBe(200)
    expect(webauthn.verifyRegistrationResponse).toHaveBeenCalledWith(expect.objectContaining({
      expectedChallenge: 'sfida-1', expectedOrigin: ORIGINE, expectedRPID: 'massimolaurenzi83.github.io', requireUserVerification: true,
    }))
    expect(rpc).toHaveBeenCalledWith('pk_salva', { p_id: 'cred-nuova', p_partecipante: CICCIO.id, p_chiave: aBase64Url(new Uint8Array([9, 8, 7])), p_contatore: 0, p_trasporti: ['internal'] })
  })

  it('registra: sfida scaduta o impronta non verificata → niente salvataggio', async () => {
    for (const stato of [{ sfida: null }, { verificata: false }]) {
      const { gestore, rpc } = finte(stato)
      expect((await chiedi(gestore, { azione: 'registra', risposta: {} })).status).toBe(400)
      expect(rpc).not.toHaveBeenCalledWith('pk_salva', expect.anything())
    }
  })

  it('accedi: verifica con la chiave salvata e collega il telefono nuovo', async () => {
    const { gestore, rpc, webauthn } = finte({ collegato: false })
    expect((await chiedi(gestore, { azione: 'opzioni-accesso' })).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('pk_sfida', { p_uid: 'uid-1', p_sfida: 'sfida-accesso' })
    const r = await chiedi(gestore, { azione: 'accedi', risposta: { id: 'cred-1' } })
    expect(await r.json()).toEqual({ ok: true, nome: 'Ciccio' })
    const arg = webauthn.verifyAuthenticationResponse.mock.calls[0] as unknown as [{ credential: { publicKey: Uint8Array; counter: number } }]
    expect([...arg[0].credential.publicKey]).toEqual([1, 2, 3])
    expect(arg[0].credential.counter).toBe(4)
    expect(rpc).toHaveBeenCalledWith('pk_accedi', { p_id: 'cred-1', p_uid: 'uid-1', p_contatore: 5 })
  })

  it('accedi: impronta sconosciuta o non verificata → il telefono resta scollegato', async () => {
    for (const [stato, codice] of [[{ credenziale: false }, 404], [{ verificata: false }, 400]] as const) {
      const { gestore, rpc } = finte(stato)
      expect((await chiedi(gestore, { azione: 'accedi', risposta: { id: 'cred-1' } })).status).toBe(codice)
      expect(rpc).not.toHaveBeenCalledWith('pk_accedi', expect.anything())
    }
  })

  it('base64url: andata e ritorno', () => {
    const b = new Uint8Array([0, 255, 62, 63, 250])
    expect([...daBase64Url(aBase64Url(b))]).toEqual([...b])
  })
})
