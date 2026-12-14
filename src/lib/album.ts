// Album: chiamate al database (migrazione 20261220000001_album.sql) e copie ridotte nel bucket privato "album".
import type { Paese } from '../contenuti/tipi'
import { ErroreServer } from './sessione'

export type Foto = {
  id: string; autore: string; percorso: string; paese: Paese | null; giorno: number | null; slug: string | null
  scattataIl: string | null; statoHp: 'attesa' | 'inviato'; cuori: string[]
}
export type NuovaFoto = { paese: Paese | null; giorno: number | null; slug: string | null; scattataIl: string | null }

type Risposta = { data: unknown; error: { message: string } | null }
export type ClientAlbum = {
  rpc(funzione: string, argomenti?: Record<string, unknown>): PromiseLike<Risposta>
  from(tabella: string): { select(colonne: string): PromiseLike<Risposta> }
  storage: {
    from(bucket: string): {
      upload(percorso: string, file: Blob, opzioni?: Record<string, unknown>): PromiseLike<Risposta>
      remove(percorsi: string[]): PromiseLike<Risposta>
      createSignedUrls(percorsi: string[], secondi: number): PromiseLike<{ data: { path: string | null; signedUrl: string }[] | null; error: { message: string } | null }>
    }
  }
}

export function creaApiAlbum(client: ClientAlbum) {
  async function attendi(p: PromiseLike<Risposta>) {
    let r: Risposta
    try { r = await p } catch (e) { throw new ErroreServer(String(e)) }
    if (r.error) throw new ErroreServer(r.error.message)
    return r.data
  }
  return {
    async lista(): Promise<Foto[]> {
      type Riga = { id: string; autore: string; percorso: string; paese: Paese | null; giorno: number | null; slug: string | null; scattata_il: string | null; stato_hp: 'attesa' | 'inviato' }
      const [foto, cuori] = await Promise.all([
        attendi(client.from('photos').select('id, autore, percorso, paese, giorno, slug, scattata_il, stato_hp')) as Promise<Riga[] | null>,
        attendi(client.from('photo_hearts').select('foto, partecipante')) as Promise<{ foto: string; partecipante: string }[] | null>,
      ])
      return (foto ?? []).map((f) => ({
        id: f.id, autore: f.autore, percorso: f.percorso, paese: f.paese, giorno: f.giorno, slug: f.slug, scattataIl: f.scattata_il, statoHp: f.stato_hp,
        cuori: (cuori ?? []).filter((c) => c.foto === f.id).map((c) => c.partecipante),
      })).sort((a, b) => (b.scattataIl ?? '').localeCompare(a.scattataIl ?? ''))
    },
    /** Carica la copia ridotta e crea la riga; se la riga non si crea, toglie il file (niente foto fantasma). */
    async carica(ridotta: Blob, info: NuovaFoto): Promise<string> {
      const percorso = `${crypto.randomUUID()}.jpg`
      await attendi(client.storage.from('album').upload(percorso, ridotta, { contentType: 'image/jpeg', upsert: false }))
      try {
        return (await attendi(client.rpc('aggiungi_foto', {
          p_percorso: percorso, p_paese: info.paese, p_giorno: info.giorno, p_slug: info.slug, p_scattata_il: info.scattataIl, p_byte: ridotta.size,
        }))) as string
      } catch (e) {
        void Promise.resolve(client.storage.from('album').remove([percorso])).catch(() => {})
        throw e
      }
    },
    async links(percorsi: string[]): Promise<Record<string, string>> {
      if (!percorsi.length) return {}
      const r = await client.storage.from('album').createSignedUrls(percorsi, 3600)
      if (r.error || !r.data) throw new ErroreServer(r.error?.message ?? 'link non disponibili')
      return Object.fromEntries(r.data.filter((x) => x.path).map((x) => [x.path!, x.signedUrl]))
    },
    cuore: async (id: string) => { await attendi(client.rpc('cuore_foto', { p_id: id })) },
    async togli(f: Pick<Foto, 'id' | 'percorso'>) {
      await attendi(client.rpc('togli_foto', { p_id: f.id }))
      void Promise.resolve(client.storage.from('album').remove([f.percorso])).catch(() => {})
    },
    segnaOriginale: async (id: string) => { await attendi(client.rpc('segna_originale', { p_id: id })) },
    spazio: async () => Number(await attendi(client.rpc('spazio_album'))),
  }
}
export type ApiAlbum = ReturnType<typeof creaApiAlbum>
