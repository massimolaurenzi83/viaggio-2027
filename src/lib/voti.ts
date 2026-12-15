// Voto: chiamate al database (funzioni RPC della migrazione 20261215000001_voto.sql) e funzioni pure.
import type { Luogo, Paese } from '../contenuti/tipi'
import { ErroreServer } from './sessione'

/** 0 = salto, 1–5 = stelle, 6 = imperdibile. */
export type Valore = 0 | 1 | 2 | 3 | 4 | 5 | 6
export const SALTO = 0
export const IMPERDIBILE = 6

export class ErroreVotazioneChiusa extends Error { name = 'ErroreVotazioneChiusa' }

export function etichettaValore(v: number): string {
  if (v === SALTO) return 'Salto'
  if (v === IMPERDIBILE) return 'Imperdibile'
  return v === 1 ? '1 stella' : `${v} stelle`
}

/** Luoghi del paese da votare: prima i "da vedere", poi i cibi, nell'ordine del catalogo. */
export function mazzo(luoghi: Luogo[], paese: Paese, voti: Map<string, number>, soloDaVotare = false, disattivati = new Set<string>()) {
  const delPaese = luoghi.filter((l) => l.paese === paese && !disattivati.has(l.slug) && !(soloDaVotare && voti.has(l.slug)))
  return [...delPaese.filter((l) => l.categoria === 'luogo'), ...delPaese.filter((l) => l.categoria === 'cibo')]
}

export type Avanzamento = { id: string; nome: string; colore: string; avatar: string | null; ny: Conteggio; mx: Conteggio }
export type Conteggio = { votati: number; totale: number }
export type StatoVoto = { votoSegreto: boolean; votazioneAperta: boolean; sbloccata: Record<Paese, boolean> }
export type RigaClassifica = {
  slug: string; categoria: 'luogo' | 'cibo'; punteggio: number; imperdibili: number; votanti: number
  jolly: string[]; voti: { nome: string; valore: number }[]
}
/** Stato di "Pronti a partire": le mie spunte, quelle di gruppo, le mie voci della valigia e i conteggi di tutti. */
export type StatoPronti = {
  mie_voci: string[]; gruppo: { voce: string; chi: string }[]; mie: { id: number; testo: string; fatta: boolean }[]
  persone: { id: string; nome: string; avatar: string | null; colore: string; voci: number; mie: number; mie_fatte: number }[]
}
export type Profilo = { avatar: string | null; colore: string; preferenze: Record<string, unknown>; trailerVisto: boolean }

type ClientRpc = {
  rpc(funzione: string, argomenti?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>
}

export function creaApiVoti(client: ClientRpc) {
  async function chiama<T>(funzione: string, argomenti?: Record<string, unknown>): Promise<T> {
    let r: { data: unknown; error: { message: string } | null }
    try {
      r = await (argomenti ? client.rpc(funzione, argomenti) : client.rpc(funzione))
    } catch (e) {
      throw new ErroreServer(String(e))
    }
    if (r.error) {
      if (/votazione chiusa/.test(r.error.message)) throw new ErroreVotazioneChiusa(r.error.message)
      throw new ErroreServer(r.error.message)
    }
    return r.data as T
  }

  return {
    vota: (slug: string, valore: Valore) => chiama<void>('vota', { p_slug: slug, p_valore: valore }),
    togliVoto: (slug: string) => chiama<void>('togli_voto', { p_slug: slug }),
    usaJolly: (slug: string) => chiama<void>('usa_jolly', { p_slug: slug }),
    togliJolly: (paese: Paese) => chiama<void>('togli_jolly', { p_paese: paese }),
    async mieiJolly(): Promise<Partial<Record<Paese, string>>> {
      const righe = (await chiama<{ paese: Paese; slug: string }[] | null>('miei_jolly')) ?? []
      return Object.fromEntries(righe.map((r) => [r.paese, r.slug]))
    },
    async mieiVoti(): Promise<Map<string, Valore>> {
      const righe = (await chiama<{ slug: string; valore: Valore }[] | null>('miei_voti')) ?? []
      return new Map(righe.map((r) => [r.slug, r.valore]))
    },
    async avanzamento(): Promise<Avanzamento[]> {
      type Riga = { participant_id: string; nome: string; colore: string; avatar: string | null; paese: Paese; votati: number; totale: number }
      const righe = (await chiama<Riga[] | null>('avanzamento')) ?? []
      const persone = new Map<string, Avanzamento>()
      for (const r of righe) {
        const p = persone.get(r.participant_id) ?? {
          id: r.participant_id, nome: r.nome, colore: r.colore, avatar: r.avatar,
          ny: { votati: 0, totale: 0 }, mx: { votati: 0, totale: 0 },
        }
        p[r.paese] = { votati: r.votati, totale: r.totale }
        persone.set(r.participant_id, p)
      }
      return [...persone.values()]
    },
    classifica: async (paese: Paese) => (await chiama<RigaClassifica[] | null>('classifica', { p_paese: paese })) ?? [],
    async stato(): Promise<StatoVoto> {
      const [r] = (await chiama<{ voto_segreto: boolean; votazione_aperta: boolean; sbloccata_ny: boolean; sbloccata_mx: boolean }[]>('stato_voto')) ?? []
      return { votoSegreto: r.voto_segreto, votazioneAperta: r.votazione_aperta, sbloccata: { ny: r.sbloccata_ny, mx: r.sbloccata_mx } }
    },
    impostaVoto: (segreto: boolean, aperta: boolean) => chiama<void>('imposta_voto', { p_segreto: segreto, p_aperta: aperta }),
    attivaLuogo: (slug: string, attivo: boolean) => chiama<void>('attiva_luogo', { p_slug: slug, p_attivo: attivo }),
    disattivati: async () => new Set((await chiama<string[] | null>('luoghi_disattivati')) ?? []),
    luoghiAdmin: async () => (await chiama<{ slug: string; paese: Paese; categoria: string; attivo: boolean }[] | null>('luoghi_admin')) ?? [],
    /** Il mio ultimo consiglio del venerdì arrivato: '/consiglio/<id>' o '/luogo/<slug>', oppure null. */
    mioConsiglio: () => chiama<string | null>('mio_consiglio'),
    pronti: () => chiama<StatoPronti>('pronti'),
    segnaPronto: (voce: string, fatta: boolean) => chiama<void>('segna_pronto', { p_voce: voce, p_fatta: fatta }),
    aggiungiMia: (testo: string) => chiama<number>('aggiungi_mia', { p_testo: testo }),
    segnaMia: (id: number, fatta: boolean) => chiama<void>('segna_mia', { p_id: id, p_fatta: fatta }),
    togliMia: (id: number) => chiama<void>('togli_mia', { p_id: id }),
    salvaProfilo: (p: Profilo) =>
      chiama<void>('salva_profilo', { p_avatar: p.avatar, p_colore: p.colore, p_preferenze: p.preferenze, p_trailer_visto: p.trailerVisto }),
  }
}

export type ApiVoti = ReturnType<typeof creaApiVoti>
