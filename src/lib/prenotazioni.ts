// Prenotazioni: chiamate al database (migrazione 20261217000001_prenotazioni.sql) e allegati nel bucket privato "allegati".
import type { Tipo } from '../prenotazioni/passi'
import { ErroreServer } from './sessione'

export type Prenotazione = {
  id: string; tipo: Tipo; titolo: string; dati: Record<string, string>; data: string
  fuso: string | null; slug: string | null; allegato: string | null; creatoDa: string | null
}
export type NuovaPrenotazione = {
  id?: string; tipo: Tipo; titolo: string; dati: Record<string, string>; data: string; fuso?: string; slug?: string; allegato?: string
}

const MAX_ALLEGATO = 10 * 1024 * 1024
const TIPI_ALLEGATO = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']

/** null se l'allegato va bene, altrimenti il messaggio da mostrare. */
export function controllaAllegato(f: { type: string; size: number }): string | null {
  if (!TIPI_ALLEGATO.includes(f.type)) return 'Si può allegare un PDF o una foto (JPG, PNG, HEIC).'
  if (f.size > MAX_ALLEGATO) return 'Il file è troppo grande: al massimo 10 MB. Prova con uno screenshot.'
  return null
}

type Risposta = { data: unknown; error: { message: string } | null }
type ClientPrenotazioni = {
  rpc(funzione: string, argomenti?: Record<string, unknown>): PromiseLike<Risposta>
  from(tabella: string): { select(colonne: string): { order(c: string): PromiseLike<Risposta> } }
  storage: {
    from(bucket: string): {
      upload(percorso: string, file: File, opzioni?: Record<string, unknown>): PromiseLike<Risposta>
      createSignedUrl(percorso: string, secondi: number): PromiseLike<{ data: { signedUrl: string } | null; error: { message: string } | null }>
    }
  }
}

const pulisci = (nome: string) => nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '')

export function creaApiPrenotazioni(client: ClientPrenotazioni) {
  async function attendi(p: PromiseLike<Risposta>) {
    let r: Risposta
    try { r = await p } catch (e) { throw new ErroreServer(String(e)) }
    if (r.error) throw new ErroreServer(r.error.message)
    return r.data
  }
  return {
    async lista(): Promise<Prenotazione[]> {
      type Riga = Omit<Prenotazione, 'creatoDa'> & { creato_da: string | null }
      const righe = ((await attendi(client.from('bookings').select('id, tipo, titolo, dati, data, fuso, slug, allegato, creato_da').order('data'))) ?? []) as Riga[]
      return righe.map(({ creato_da, ...r }) => ({ ...r, creatoDa: creato_da }))
    },
    salva: async (p: NuovaPrenotazione) => (await attendi(client.rpc('salva_prenotazione', {
      p_id: p.id ?? null, p_tipo: p.tipo, p_titolo: p.titolo, p_dati: p.dati, p_data: p.data,
      p_fuso: p.fuso ?? null, p_slug: p.slug ?? null, p_allegato: p.allegato ?? null,
    }))) as string,
    togli: async (id: string) => { await attendi(client.rpc('togli_prenotazione', { p_id: id })) },
    async caricaAllegato(file: File): Promise<string> {
      const percorso = `${crypto.randomUUID()}/${pulisci(file.name) || 'allegato'}`
      await attendi(client.storage.from('allegati').upload(percorso, file, { contentType: file.type, upsert: false }))
      return percorso
    },
    /** Link temporaneo (1 ora) all'allegato: il bucket è privato, mai link pubblici. */
    async linkAllegato(percorso: string): Promise<string> {
      let r
      try { r = await client.storage.from('allegati').createSignedUrl(percorso, 3600) } catch (e) { throw new ErroreServer(String(e)) }
      if (r.error || !r.data) throw new ErroreServer(r.error?.message ?? 'link non disponibile')
      return r.data.signedUrl
    },
  }
}
export type ApiPrenotazioni = ReturnType<typeof creaApiPrenotazioni>

/**
 * Scarica l'allegato dalla pagina (così passa dal service worker e resta in cache per l'offline) e restituisce un link locale.
 * Senza rete il link firmato non si può chiedere: si usa lo stesso indirizzo senza token, che la cache riconosce.
 */
export async function scaricaAllegato(api: Pick<ApiPrenotazioni, 'linkAllegato'>, percorso: string, baseSupabase: string): Promise<string> {
  let link: string
  try { link = await api.linkAllegato(percorso) } catch { link = `${baseSupabase}/storage/v1/object/sign/allegati/${percorso}` }
  const r = await fetch(link)
  if (!r.ok) throw new ErroreServer(`allegato ${r.status}`)
  return URL.createObjectURL(await r.blob())
}
