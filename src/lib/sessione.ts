import { estraiCodice } from './codici'

export type Partecipante = {
  id: string; nome: string; colore: string; isAdmin: boolean
  /** Profilo scelto in "Chi sei" (Fase 3). */
  avatar: string | null; preferenze: Record<string, unknown>; trailerVisto: boolean
}

/** Rete assente, Supabase in pausa o non raggiungibile. */
export class ErroreServer extends Error { name = 'ErroreServer' }
/** Più di 10 codici sbagliati nell'ultima ora da questo dispositivo. */
export class ErroreTroppiTentativi extends Error { name = 'ErroreTroppiTentativi' }
/** Codice inesistente, revocato o scritto male. */
export class ErroreCodice extends Error { name = 'ErroreCodice' }

type RigaPartecipante = {
  id: string; nome: string; colore: string; is_admin: boolean
  avatar?: string | null; preferenze?: Record<string, unknown> | null; trailer_visto?: boolean
}
type RispostaRpc = { data: unknown; error: { message: string } | null }

/** La parte del client Supabase usata qui (così i test passano un client finto). */
export type ClientSessione = {
  auth: {
    getSession(): Promise<{ data: { session: unknown | null }; error: unknown }>
    signInAnonymously(): Promise<{ error: unknown }>
  }
  rpc(funzione: string, argomenti?: Record<string, unknown>): PromiseLike<RispostaRpc>
}

const mappa = (r: RigaPartecipante): Partecipante => ({
  id: r.id, nome: r.nome, colore: r.colore, isAdmin: r.is_admin,
  avatar: r.avatar ?? null, preferenze: r.preferenze ?? {}, trailerVisto: r.trailer_visto ?? false,
})

async function chiama(client: ClientSessione, funzione: string, argomenti?: Record<string, unknown>) {
  let risposta: RispostaRpc
  try {
    risposta = await (argomenti ? client.rpc(funzione, argomenti) : client.rpc(funzione))
  } catch (e) {
    throw new ErroreServer(String(e))
  }
  if (risposta.error) {
    if (/troppi tentativi/.test(risposta.error.message)) throw new ErroreTroppiTentativi(risposta.error.message)
    throw new ErroreServer(risposta.error.message)
  }
  return (risposta.data ?? []) as RigaPartecipante[]
}

async function haSessione(client: ClientSessione): Promise<boolean> {
  try {
    const { data, error } = await client.auth.getSession()
    // Un rinnovo del token fallito (rete assente, Supabase in pausa) non vuol dire "non collegato":
    // la sessione resta salvata e va riprovata, non sostituita con una nuova.
    if (error) throw new ErroreServer(String((error as { message?: string }).message ?? error))
    return data.session != null
  } catch (e) {
    if (e instanceof ErroreServer) throw e
    throw new ErroreServer(String(e))
  }
}

export async function assicuraSessione(client: ClientSessione): Promise<void> {
  if (await haSessione(client)) return
  let esito: { error: unknown }
  try {
    esito = await client.auth.signInAnonymously()
  } catch (e) {
    throw new ErroreServer(String(e))
  }
  if (esito.error) throw new ErroreServer(String(esito.error))
}

export async function accediConCodice(client: ClientSessione, input: string): Promise<Partecipante> {
  const codice = estraiCodice(input)
  if (!codice) throw new ErroreCodice('codice non valido')
  await assicuraSessione(client)
  const righe = await chiama(client, 'redeem_invite', { codice })
  if (righe.length === 0) throw new ErroreCodice('codice non riconosciuto')
  return mappa(righe[0])
}

export async function caricaPartecipante(client: ClientSessione): Promise<Partecipante | null> {
  if (!(await haSessione(client))) return null
  const righe = await chiama(client, 'chi_sono')
  return righe.length ? mappa(righe[0]) : null
}
