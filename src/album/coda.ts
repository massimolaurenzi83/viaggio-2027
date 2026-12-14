// Coda degli originali per l'HP di Ciccio: le foto in alta qualità restano sul telefono (IndexedDB)
// finché il servizio sull'HP non le riceve. Se l'HP è spento si riprova alla prossima apertura dell'album.
import { clientSupabase } from '../lib/supabase'

export type Deposito = {
  metti(id: string, blob: Blob): Promise<void>
  tutti(): Promise<{ id: string; blob: Blob }[]>
  togli(id: string): Promise<void>
}
type Opzioni = { deposito: Deposito; indirizzo: string; token(): Promise<string | null>; invia: typeof fetch }

export function creaCoda({ deposito, indirizzo, token, invia }: Opzioni) {
  let inCorso: Promise<void> | null = null
  return {
    async accoda(id: string, blob: Blob) { if (indirizzo) await deposito.metti(id, blob) },
    /** Manda quello che c'è in coda; una sola corsa alla volta. */
    invia(api: { segnaOriginale(id: string): Promise<void> }): Promise<void> {
      if (!indirizzo) return Promise.resolve()
      inCorso ??= (async () => {
        try {
          const t = await token()
          if (!t) return
          for (const { id, blob } of await deposito.tutti()) {
            let r: Response
            try {
              r = await invia(`${indirizzo.replace(/\/$/, '')}/originali/${id}`, {
                method: 'POST', body: blob, headers: { Authorization: `Bearer ${t}`, 'Content-Type': blob.type || 'application/octet-stream' },
              })
            } catch { return }
            if (r.ok || r.status === 409) {
              await api.segnaOriginale(id).catch(() => {})
              await deposito.togli(id)
            } else if (r.status >= 500 || r.status === 401) return
          }
        } finally { inCorso = null }
      })()
      return inCorso
    },
  }
}

// Deposito IndexedDB ------------------------------------------------------------------------------
function db(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open('viaggio-2027-album', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('originali')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  })
}
async function op<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db()
  return new Promise((ok, no) => { const r = f(d.transaction('originali', modo).objectStore('originali')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
}
const depositoIdb: Deposito = {
  metti: async (id, blob) => { await op('readwrite', (s) => s.put(blob, id)) },
  async tutti() {
    const [chiavi, valori] = await Promise.all([op('readonly', (s) => s.getAllKeys()), op('readonly', (s) => s.getAll())])
    return chiavi.map((k, i) => ({ id: String(k), blob: valori[i] as Blob }))
  },
  togli: async (id) => { await op('readwrite', (s) => s.delete(id)) },
}

const predefinita = creaCoda({
  deposito: depositoIdb,
  indirizzo: (import.meta.env.VITE_ALBUM_HP as string | undefined) ?? '',
  token: async () => { try { return (await clientSupabase().auth.getSession()).data.session?.access_token ?? null } catch { return null } },
  invia: (...a) => fetch(...a),
})
export const accodaOriginale = (id: string, blob: Blob) => predefinita.accoda(id, blob)
export const inviaOriginali = (api: { segnaOriginale(id: string): Promise<void> }) => predefinita.invia(api)
