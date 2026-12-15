// Funzione del server (Supabase Edge Function, Deno): accesso con impronta (passkey / WebAuthn).
// Un solo file, da incollare nell'editor di Supabase (Edge Functions → impronta). "Verify JWT" va spento:
// il token dell'utente lo controlla la funzione stessa.
// Richieste (POST, JSON { azione, risposta? }) con il token dell'utente anonimo del telefono:
//   opzioni-registrazione → (telefono già collegato) opzioni per creare la passkey
//   registra              → verifica e salva la passkey
//   opzioni-accesso       → opzioni per usare la passkey (telefono anche non collegato)
//   accedi                → verifica la passkey e collega il telefono alla persona

import { createClient } from 'npm:@supabase/supabase-js@2'
import * as simpleWebAuthn from 'npm:@simplewebauthn/server@13'

/** Siti da cui si può usare l'impronta, con il loro "rpID". */
export const ORIGINI: Record<string, string> = {
  'https://massimolaurenzi83.github.io': 'massimolaurenzi83.github.io',
  'http://localhost:5173': 'localhost',
}

type Esito = { data: unknown; error: { message: string } | null }
type JsonQualsiasi = Record<string, unknown>
/** Le parti di @simplewebauthn/server usate qui (nei test sono finte). */
export type WebAuthn = {
  generateRegistrationOptions(o: JsonQualsiasi): Promise<{ challenge: string } & JsonQualsiasi>
  verifyRegistrationResponse(o: JsonQualsiasi): Promise<{
    verified: boolean
    registrationInfo?: { credential: { id: string; publicKey: Uint8Array; counter: number; transports?: string[] } }
  }>
  generateAuthenticationOptions(o: JsonQualsiasi): Promise<{ challenge: string } & JsonQualsiasi>
  verifyAuthenticationResponse(o: JsonQualsiasi): Promise<{ verified: boolean; authenticationInfo: { newCounter: number } }>
}
export type Dipendenze = {
  rpc(funzione: string, argomenti: JsonQualsiasi): Promise<Esito>
  /** L'id dell'utente dal token, o null se il token non è valido. */
  utente(token: string): Promise<string | null>
  webauthn: WebAuthn
}

export const aBase64Url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const daBase64Url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export function creaGestore(d: Dipendenze) {
  return async (richiesta: Request): Promise<Response> => {
    const origine = richiesta.headers.get('Origin') ?? ''
    const rpID = ORIGINI[origine]
    const cors = {
      'Access-Control-Allow-Origin': rpID ? origine : 'null',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      Vary: 'Origin',
    }
    const json = (corpo: unknown, status = 200) => Response.json(corpo, { status, headers: cors })
    if (richiesta.method === 'OPTIONS') return new Response('ok', { headers: cors })
    if (!rpID) return json({ errore: 'origine non ammessa' }, 403)

    const token = (richiesta.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const uid = token ? await d.utente(token) : null
    if (!uid) return json({ errore: 'non autenticato' }, 401)

    let corpo: { azione?: string; risposta?: JsonQualsiasi }
    try { corpo = await richiesta.json() } catch { return json({ errore: 'richiesta non valida' }, 400) }

    const rpc = async <T>(funzione: string, argomenti: JsonQualsiasi): Promise<T> => {
      const r = await d.rpc(funzione, argomenti)
      if (r.error) throw new Error(r.error.message)
      return r.data as T
    }

    try {
      switch (corpo.azione) {
        case 'opzioni-registrazione': {
          const [io] = await rpc<{ id: string; nome: string }[]>('pk_chi', { p_uid: uid })
          if (!io) return json({ errore: 'telefono non collegato' }, 403)
          const esistenti = await rpc<{ id: string; trasporti: string[] | null }[]>('pk_credenziali', { p_partecipante: io.id })
          const opzioni = await d.webauthn.generateRegistrationOptions({
            rpName: 'Viaggio 2027', rpID, userName: io.nome, userDisplayName: `${io.nome} · Viaggio 2027`,
            userID: new TextEncoder().encode(io.id), attestationType: 'none',
            excludeCredentials: esistenti.map((c) => ({ id: c.id, transports: c.trasporti ?? undefined })),
            authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
          })
          await rpc('pk_sfida', { p_uid: uid, p_sfida: opzioni.challenge })
          return json(opzioni)
        }
        case 'registra': {
          const [io] = await rpc<{ id: string; nome: string }[]>('pk_chi', { p_uid: uid })
          if (!io) return json({ errore: 'telefono non collegato' }, 403)
          const sfida = await rpc<string | null>('pk_prendi_sfida', { p_uid: uid })
          if (!sfida) return json({ errore: 'sfida scaduta' }, 400)
          const v = await d.webauthn.verifyRegistrationResponse({
            response: corpo.risposta, expectedChallenge: sfida, expectedOrigin: origine, expectedRPID: rpID, requireUserVerification: true,
          })
          if (!v.verified || !v.registrationInfo) return json({ errore: 'impronta non verificata' }, 400)
          const c = v.registrationInfo.credential
          await rpc('pk_salva', { p_id: c.id, p_partecipante: io.id, p_chiave: aBase64Url(c.publicKey), p_contatore: c.counter, p_trasporti: c.transports ?? null })
          return json({ ok: true })
        }
        case 'opzioni-accesso': {
          const opzioni = await d.webauthn.generateAuthenticationOptions({ rpID, userVerification: 'required', allowCredentials: [] })
          await rpc('pk_sfida', { p_uid: uid, p_sfida: opzioni.challenge })
          return json(opzioni)
        }
        case 'accedi': {
          const sfida = await rpc<string | null>('pk_prendi_sfida', { p_uid: uid })
          if (!sfida) return json({ errore: 'sfida scaduta' }, 400)
          const id = String(corpo.risposta?.id ?? '')
          const [k] = await rpc<{ partecipante: string; chiave: string; contatore: number; trasporti: string[] | null }[]>('pk_trova', { p_id: id })
          if (!k) return json({ errore: 'impronta sconosciuta' }, 404)
          const v = await d.webauthn.verifyAuthenticationResponse({
            response: corpo.risposta, expectedChallenge: sfida, expectedOrigin: origine, expectedRPID: rpID, requireUserVerification: true,
            credential: { id, publicKey: daBase64Url(k.chiave), counter: Number(k.contatore), transports: k.trasporti ?? undefined },
          })
          if (!v.verified) return json({ errore: 'impronta non verificata' }, 400)
          const [io] = await rpc<{ id: string; nome: string }[]>('pk_accedi', { p_id: id, p_uid: uid, p_contatore: v.authenticationInfo.newCounter })
          return json({ ok: true, nome: io?.nome })
        }
        default:
          return json({ errore: 'azione sconosciuta' }, 400)
      }
    } catch (e) {
      // Una risposta dell'impronta malformata fa lanciare la verifica: è un errore della richiesta, non del server.
      return json({ errore: String((e as Error).message ?? e) }, 400)
    }
  }
}

// --- Avvio su Supabase (Deno). Nei test (Node) non c'è Deno e questa parte non parte. ---
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void } | undefined
if (typeof Deno !== 'undefined') {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  Deno.serve(creaGestore({
    rpc: async (f, a) => await db.rpc(f, a),
    utente: async (token) => (await db.auth.getUser(token)).data.user?.id ?? null,
    webauthn: simpleWebAuthn as unknown as WebAuthn,
  }))
}
