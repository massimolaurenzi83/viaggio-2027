import { beforeEach, describe, expect, it, vi } from 'vitest'
import { accediConImpronta, attivaImpronta, ErroreImprontaAnnullata, ErroreImprontaSconosciuta, improntaSegnata, type ClientImpronta } from './impronta'

const CICCIO = { id: 'p1', nome: 'Ciccio', colore: '#FF4FA0', is_admin: true }

function client(risposte: Record<string, { data?: unknown; error?: unknown }> = {}) {
  const invoke = vi.fn(async (_nome: string, o: { body: { azione: string } }) => ({ data: null, error: null, ...risposte[o.body.azione] }))
  const c = {
    auth: {
      // Prima nessuna sessione (telefono appena pulito), poi quella anonima appena aperta.
      getSession: vi.fn().mockResolvedValueOnce({ data: { session: null }, error: null }).mockResolvedValue({ data: { session: {} }, error: null }),
      signInAnonymously: vi.fn(async () => ({ error: null })) },
    rpc: vi.fn(async () => ({ data: [CICCIO], error: null })),
    functions: { invoke },
  }
  return c as typeof c & ClientImpronta
}
const browser = (fa: Partial<{ startRegistration: () => Promise<unknown>; startAuthentication: () => Promise<unknown> }> = {}) => ({
  startRegistration: vi.fn(async () => ({ id: 'cred', tipo: 'registrazione' })),
  startAuthentication: vi.fn(async () => ({ id: 'cred', tipo: 'accesso' })),
  ...fa,
})
const errore = (name: string, code?: string) => Object.assign(new Error(name), { name, code })

beforeEach(() => localStorage.clear())

describe('attivaImpronta', () => {
  it('chiede le opzioni, fa creare la passkey al telefono e la fa salvare; poi se lo ricorda', async () => {
    const c = client({ 'opzioni-registrazione': { data: { challenge: 'x' } } })
    const b = browser()
    await attivaImpronta(c, b)
    expect(b.startRegistration).toHaveBeenCalledWith({ optionsJSON: { challenge: 'x' } })
    expect(c.functions.invoke).toHaveBeenLastCalledWith('impronta', { body: { azione: 'registra', risposta: { id: 'cred', tipo: 'registrazione' } } })
    expect(improntaSegnata()).toBe(true)
  })

  it('se il telefono ce l\'ha già, va bene così', async () => {
    await attivaImpronta(client(), browser({ startRegistration: async () => { throw errore('InvalidStateError', 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED') } }))
    expect(improntaSegnata()).toBe(true)
  })

  it('annullata dall\'utente: errore dedicato e niente segno', async () => {
    await expect(attivaImpronta(client(), browser({ startRegistration: async () => { throw errore('NotAllowedError') } })))
      .rejects.toBeInstanceOf(ErroreImprontaAnnullata)
    expect(improntaSegnata()).toBe(false)
  })
})

describe('accediConImpronta', () => {
  it('apre una sessione, fa usare la passkey, il server collega il telefono e torna la persona', async () => {
    const c = client({ 'opzioni-accesso': { data: { challenge: 'y' } } })
    const b = browser()
    const p = await accediConImpronta(c, b)
    expect(c.auth.signInAnonymously).toHaveBeenCalled()
    expect(b.startAuthentication).toHaveBeenCalledWith({ optionsJSON: { challenge: 'y' } })
    expect(c.functions.invoke).toHaveBeenCalledWith('impronta', { body: { azione: 'accedi', risposta: { id: 'cred', tipo: 'accesso' } } })
    expect(p).toMatchObject({ id: 'p1', nome: 'Ciccio' })
    expect(improntaSegnata()).toBe(true)
  })

  it('passkey non riconosciuta dal server (404): errore dedicato', async () => {
    const c = client({ accedi: { error: { name: 'FunctionsHttpError', context: new Response('{}', { status: 404 }) } } })
    await expect(accediConImpronta(c, browser())).rejects.toBeInstanceOf(ErroreImprontaSconosciuta)
  })

  it('annullata: errore dedicato', async () => {
    await expect(accediConImpronta(client(), browser({ startAuthentication: async () => { throw errore('NotAllowedError') } })))
      .rejects.toBeInstanceOf(ErroreImprontaAnnullata)
  })
})
