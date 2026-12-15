// Notifiche push: iscrizione del telefono (Web Push con chiave VAPID) e segnale "sto ascoltando un'audioguida".
import { clientSupabase } from '../lib/supabase'

type Rpc = (funzione: string, argomenti: Record<string, unknown>) => PromiseLike<{ error: { message: string } | null }>
const rpcPredefinita: Rpc = (f, a) => clientSupabase().rpc(f, a)
const chiave = () => import.meta.env.VITE_VAPID_PUBLIC as string | undefined

/** Su iPhone le push funzionano solo con l'app installata nella schermata Home (lì PushManager esiste). */
export const pushSupportato = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!chiave()

function base64url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4))
  return Uint8Array.from(b, (c) => c.charCodeAt(0))
}

/** Va chiamata durante il tocco dell'utente (iPhone lo richiede), prima di qualsiasi attesa. */
export function chiediPermesso(): Promise<NotificationPermission> {
  if (!pushSupportato()) return Promise.resolve('denied')
  return Notification.permission === 'default' ? Notification.requestPermission() : Promise.resolve(Notification.permission)
}

/** `passo` dice a che punto si è (per capire dove si blocca un telefono). */
export async function iscrivi(rpc: Rpc = rpcPredefinita, passo: (p: string) => void = () => {}): Promise<void> {
  passo('servizio')
  const reg = await navigator.serviceWorker.ready
  passo('iscrizione')
  const sub = (await reg.pushManager.getSubscription())
    ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64url(chiave()!) as BufferSource }))
  const j = sub.toJSON()
  passo('salvataggio')
  const r = await rpc('iscrivi_push', { p_endpoint: j.endpoint, p_p256dh: j.keys?.p256dh, p_auth: j.keys?.auth })
  if (r.error) throw new Error(r.error.message)
}

/**
 * All'apertura dell'app: se il permesso c'è già e le notifiche sono volute, riscrive l'iscrizione.
 * Recupera un'iscrizione fallita senza rete o cambiata dal telefono. Non chiede mai il permesso e non dà errori.
 */
export async function rinnovaIscrizione(vuole: boolean, rpc: Rpc = rpcPredefinita): Promise<void> {
  if (!vuole || !pushSupportato() || Notification.permission !== 'granted') return
  try { await iscrivi(rpc) } catch { /* riprova alla prossima apertura */ }
}

export type StatoNotifiche = 'attive' | 'non-supportate' | 'negate' | 'da-attivare' | 'non-iscritto'

/** Come stanno le notifiche su questo telefono (per spiegarlo in "Il mio profilo"). */
export async function statoNotifiche(): Promise<StatoNotifiche> {
  if (!pushSupportato()) return 'non-supportate'
  if (Notification.permission === 'denied') return 'negate'
  if (Notification.permission !== 'granted') return 'da-attivare'
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
    return sub ? 'attive' : 'non-iscritto'
  } catch { return 'non-iscritto' }
}

export async function disiscrivi(rpc: Rpc = rpcPredefinita): Promise<void> {
  if (!pushSupportato()) return
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if (!sub) return
  await rpc('disiscrivi_push', { p_endpoint: sub.endpoint })
  await sub.unsubscribe()
}

/** Durante un'audioguida le parole a sorpresa aspettano (best effort: senza rete non succede nulla). */
export function segnalaAscolto(minuti: number, rpc: Rpc = rpcPredefinita): void {
  try { void Promise.resolve(rpc('in_ascolto', { p_minuti: Math.ceil(minuti) })).catch(() => {}) } catch { /* niente rete o niente Supabase (demo, test) */ }
}
