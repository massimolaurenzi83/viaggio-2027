// Accesso con impronta (passkey). La passkey sta nel gestore password del telefono (Google o iCloud): se si
// cancellano i dati del browser, si rientra con l'impronta invece del codice. La verifica la fa la funzione
// del server "impronta" (supabase/functions/impronta).
import { browserSupportsWebAuthn, platformAuthenticatorIsAvailable, startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { assicuraSessione, caricaPartecipante, ErroreServer, type ClientSessione, type Partecipante } from './sessione'

export type ClientImpronta = ClientSessione & {
  functions: { invoke(nome: string, opzioni: { body: unknown }): Promise<{ data: unknown; error: unknown }> }
}
/** Le due funzioni del browser (nei test sono finte). */
export type BrowserImpronta = {
  startRegistration(o: { optionsJSON: never }): Promise<unknown>
  startAuthentication(o: { optionsJSON: never }): Promise<unknown>
}
const BROWSER = { startRegistration, startAuthentication } as unknown as BrowserImpronta

/** L'utente ha chiuso la richiesta dell'impronta. */
export class ErroreImprontaAnnullata extends Error { name = 'ErroreImprontaAnnullata' }
/** Il server non conosce quella passkey (cancellata, o di un'altra app). */
export class ErroreImprontaSconosciuta extends Error { name = 'ErroreImprontaSconosciuta' }

const CHIAVE = 'viaggio-2027:impronta'
/** Su questo telefono l'impronta è attiva (lo si ricorda dopo averla creata o usata). */
export const improntaSegnata = () => localStorage.getItem(CHIAVE) === '1'
const segna = () => localStorage.setItem(CHIAVE, '1')

/** Il telefono ha un'impronta o un Face ID utilizzabili. */
export async function improntaDisponibile(): Promise<boolean> {
  try { return browserSupportsWebAuthn() && (await platformAuthenticatorIsAvailable()) } catch { return false }
}

const annullata = (e: unknown) => (e as { name?: string })?.name === 'NotAllowedError' || (e as { name?: string })?.name === 'AbortError'

async function chiama(client: ClientImpronta, body: Record<string, unknown>): Promise<unknown> {
  let r: { data: unknown; error: unknown }
  try { r = await client.functions.invoke('impronta', { body }) } catch (e) { throw new ErroreServer(String(e)) }
  if (r.error) {
    const stato = ((r.error as { context?: { status?: number } }).context)?.status
    if (stato === 404) throw new ErroreImprontaSconosciuta('impronta sconosciuta')
    throw new ErroreServer(String((r.error as { message?: string }).message ?? r.error))
  }
  return r.data
}

/** Crea la passkey per la persona collegata a questo telefono. */
export async function attivaImpronta(client: ClientImpronta, browser: BrowserImpronta = BROWSER): Promise<void> {
  const opzioni = await chiama(client, { azione: 'opzioni-registrazione' })
  let risposta: unknown
  try {
    risposta = await browser.startRegistration({ optionsJSON: opzioni as never })
  } catch (e) {
    const err = e as { name?: string; code?: string }
    if (err?.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED' || err?.name === 'InvalidStateError') { segna(); return }
    if (annullata(e)) throw new ErroreImprontaAnnullata('annullata')
    throw e
  }
  await chiama(client, { azione: 'registra', risposta })
  segna()
}

/** Rientra con la passkey: il server collega questo telefono alla persona. */
export async function accediConImpronta(client: ClientImpronta, browser: BrowserImpronta = BROWSER): Promise<Partecipante> {
  await assicuraSessione(client)
  const opzioni = await chiama(client, { azione: 'opzioni-accesso' })
  let risposta: unknown
  try {
    risposta = await browser.startAuthentication({ optionsJSON: opzioni as never })
  } catch (e) {
    if (annullata(e)) throw new ErroreImprontaAnnullata('annullata')
    throw e
  }
  await chiama(client, { azione: 'accedi', risposta })
  segna()
  const p = await caricaPartecipante(client)
  if (!p) throw new ErroreServer('telefono non collegato dopo l\'impronta')
  return p
}
