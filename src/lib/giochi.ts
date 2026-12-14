// Giochi: chiamate al database (migrazione 20261218000001_giochi.sql) e foto delle sfide nel bucket privato "sfide".
import { ErroreServer } from './sessione'

export type Timbro = { partecipante: string; slug: string; vicino: boolean; il: string }
export type RispostaQuiz = { partecipante: string; slug: string; domanda: number; giusta: boolean }
export type FotoSfida = { id: string; partecipante: string; slug: string; foto: string; il: string; cuori: string[] }
export type UsoParola = { partecipante: string; parola: string; confermatoDa: string | null }
export type BranoProposto = { id: string; partecipante: string; paese: 'ny' | 'mx'; giorno: number; titolo: string; artista: string; perche: string }
export type Playlist = { paese: 'ny' | 'mx'; giorno: number; link: string }
export type Punteggio = {
  id: string; nome: string; colore: string; timbri: number; quiz: number; sfide: number; parole: number; bingo: number; totale: number; primaLinea: string | null
}
export type StatoGiochi = {
  timbri: Timbro[]; risposte: RispostaQuiz[]; sfide: FotoSfida[]; parole: UsoParola[]
  cartelle: { partecipante: string; caselle: string[] }[]; segni: { partecipante: string; casella: number }[]
  brani: BranoProposto[]; playlist: Playlist[]; punteggi: Punteggio[]
}
export const STATO_VUOTO: StatoGiochi = { timbri: [], risposte: [], sfide: [], parole: [], cartelle: [], segni: [], brani: [], playlist: [], punteggi: [] }

type Risposta = { data: unknown; error: { message: string } | null }
export type ClientGiochi = {
  rpc(funzione: string, argomenti?: Record<string, unknown>): PromiseLike<Risposta>
  from(tabella: string): { select(colonne: string): PromiseLike<Risposta> }
  storage: {
    from(bucket: string): {
      upload(percorso: string, file: Blob, opzioni?: Record<string, unknown>): PromiseLike<Risposta>
      remove?(percorsi: string[]): PromiseLike<Risposta>
      createSignedUrl(percorso: string, secondi: number): PromiseLike<{ data: { signedUrl: string } | null; error: { message: string } | null }>
    }
  }
}

export function creaApiGiochi(client: ClientGiochi) {
  async function attendi(p: PromiseLike<Risposta>) {
    let r: Risposta
    try { r = await p } catch (e) { throw new ErroreServer(String(e)) }
    if (r.error) throw new ErroreServer(r.error.message)
    return r.data
  }
  const tutto = async <T,>(t: string) => ((await attendi(client.from(t).select('*'))) ?? []) as T[]
  const rpc = async (f: string, a: Record<string, unknown> = {}) => attendi(client.rpc(f, a))

  return {
    async stato(): Promise<StatoGiochi> {
      type R<T> = T[]
      const [timbri, risposte, foto, cuori, parole, cartelle, segni, brani, playlist, punti] = await Promise.all([
        tutto<Timbro>('checkins'), tutto<RispostaQuiz>('quiz_answers'),
        tutto<Omit<FotoSfida, 'cuori'>>('challenge_entries'), tutto<{ entry: string; partecipante: string }>('challenge_votes'),
        tutto<{ partecipante: string; parola: string; confermato_da: string | null }>('word_uses'),
        tutto<{ partecipante: string; caselle: string[] }>('bingo_cards'), tutto<{ partecipante: string; casella: number }>('bingo_marks'),
        tutto<BranoProposto>('songs_proposed'), tutto<Playlist>('playlists'),
        rpc('punteggi') as Promise<R<Omit<Punteggio, 'primaLinea'> & { prima_linea: string | null }>>,
      ])
      return {
        timbri, risposte, cartelle, segni, brani, playlist,
        sfide: foto.map((f) => ({ ...f, cuori: cuori.filter((c) => c.entry === f.id).map((c) => c.partecipante) })),
        parole: parole.map((p) => ({ partecipante: p.partecipante, parola: p.parola, confermatoDa: p.confermato_da })),
        punteggi: (punti ?? []).map(({ prima_linea, ...p }) => ({ ...p, primaLinea: prima_linea })),
      }
    },
    checkIn: async (slug: string, vicino: boolean) => { await rpc('check_in', { p_slug: slug, p_vicino: vicino }) },
    rispondiQuiz: async (slug: string, domanda: number, giusta: boolean) => { await rpc('rispondi_quiz', { p_slug: slug, p_domanda: domanda, p_giusta: giusta }) },
    /** Carica la foto e la registra; la foto precedente (o quella appena caricata, se la registrazione fallisce) si toglie da Storage. */
    async inviaSfida(slug: string, foto: Blob, precedente?: string): Promise<string> {
      const percorso = `${slug}/${crypto.randomUUID()}.jpg`
      const togli = (p: string) => { void Promise.resolve(client.storage.from('sfide').remove?.([p])).catch(() => {}) }
      await attendi(client.storage.from('sfide').upload(percorso, foto, { contentType: 'image/jpeg', upsert: false }))
      let id: string
      try { id = (await rpc('invia_sfida', { p_slug: slug, p_foto: percorso })) as string } catch (e) { togli(percorso); throw e }
      if (precedente) togli(precedente)
      return id
    },
    async linkFoto(percorso: string): Promise<string> {
      const r = await client.storage.from('sfide').createSignedUrl(percorso, 3600)
      if (r.error || !r.data) throw new ErroreServer(r.error?.message ?? 'link non disponibile')
      return r.data.signedUrl
    },
    cuoreSfida: async (id: string) => { await rpc('cuore_sfida', { p_entry: id }) },
    hoUsato: async (parola: string) => { await rpc('ho_usato_parola', { p_parola: parola }) },
    confermaParola: async (chi: string, parola: string) => { await rpc('conferma_parola', { p_chi: chi, p_parola: parola }) },
    cartellaBingo: async (caselle: string[]) => (await rpc('mia_cartella_bingo', { p_caselle: caselle })) as string[],
    segnaBingo: async (casella: number, segnato: boolean) => { await rpc('segna_bingo', { p_casella: casella, p_segnato: segnato }) },
    proponiBrano: async (b: Omit<BranoProposto, 'id' | 'partecipante'>) => {
      await rpc('proponi_brano', { p_paese: b.paese, p_giorno: b.giorno, p_titolo: b.titolo, p_artista: b.artista, p_perche: b.perche })
    },
    togliBrano: async (id: string) => { await rpc('togli_brano', { p_id: id }) },
    impostaPlaylist: async (paese: 'ny' | 'mx', giorno: number, link: string | null) => {
      await rpc('imposta_playlist', { p_paese: paese, p_giorno: giorno, p_link: link })
    },
  }
}
export type ApiGiochi = ReturnType<typeof creaApiGiochi>
