// Numeri del riepilogo finale "Il nostro viaggio": km, tappe, vincitori, foto più votate, canzone e pagelle.
import type { Paese } from '../contenuti/tipi'
import type { Foto } from '../lib/album'
import type { StatoGiochi } from '../lib/giochi'
import type { Voce } from '../lib/itinerario'
import { distanzaMetri } from '../giochi/regole'
import { giornoDellaFoto } from '../album/giorno'
import type { Impostazioni } from '../lib/itinerario'

/** Roma → New York (6.880 km) + New York → Cancún (2.490 km) + Cancún → Roma (8.700 km). */
export const KM_VOLO = 6880 + 2490 + 8700
const MOMENTI = ['mattina', 'pomeriggio', 'sera']

type LuogoMinimo = { posizione: { lat: number; lng: number }; nome: string }
export type Ingresso = {
  voci: Voce[]; giochi: StatoGiochi; album: Foto[]; luogo(slug: string): LuogoMinimo | undefined
  /** Serve per collocare nei giorni le foto delle sfide. */
  impostazioni?: Pick<Impostazioni, 'dataInizio' | 'ordine'> | null
}
export type FotoTop = { id: string; paese: Paese; giorno: number; percorso: string; sfida: boolean; autore: string; cuori: number }
export type Pagella = { id: string; nome: string; colore: string; titolo: string; motivo: string; voto: number }

const CATEGORIE = ['timbri', 'quiz', 'sfide', 'parole', 'bingo'] as const
const TITOLI: Record<(typeof CATEGORIE)[number], { titolo: string; motivo: string }> = {
  parole: { titolo: 'Poliglotta', motivo: 'ha parlato con mezzo mondo nella sua lingua' },
  timbri: { titolo: 'Collezionista di timbri', motivo: 'non ha lasciato un luogo senza timbro' },
  sfide: { titolo: 'Paparazzo', motivo: 'le foto più cliccate del gruppo' },
  quiz: { titolo: 'Secchione', motivo: 'ha ascoltato le audioguide davvero' },
  bingo: { titolo: 'Occhio di falco', motivo: 'ha visto tutto prima degli altri' },
}
const RISERVA = [
  { titolo: 'Spirito libero', motivo: 'le classifiche? meglio un altro tacos' },
  { titolo: 'Turista per caso', motivo: 'c\'era, ed era questo che contava' },
  { titolo: 'Re del relax', motivo: 'ha fatto della lentezza un\'arte' },
  { titolo: 'Fotografo ufficiale', motivo: 'sempre dietro l\'obiettivo, mai davanti' },
  { titolo: 'Navigatore', motivo: 'senza di lui/lei saremmo ancora a Times Square' },
]

export function statistiche({ voci, giochi, album, luogo, impostazioni = null }: Ingresso) {
  // Km a terra: tra le tappe consecutive di ogni giorno.
  const perGiorno = new Map<string, Voce[]>()
  for (const v of voci) perGiorno.set(`${v.paese}-${v.giorno}`, [...(perGiorno.get(`${v.paese}-${v.giorno}`) ?? []), v])
  let metri = 0
  for (const lista of perGiorno.values()) {
    const ordinate = [...lista].sort((a, b) => MOMENTI.indexOf(a.momento) - MOMENTI.indexOf(b.momento) || a.ordine - b.ordine)
    for (let i = 1; i < ordinate.length; i++) {
      const a = luogo(ordinate[i - 1].slug), b = luogo(ordinate[i].slug)
      if (a && b) metri += distanzaMetri(a.posizione, b.posizione)
    }
  }

  // Vincitori: chi ha più punti in ogni categoria (bingo: chi ha chiuso la prima linea).
  const pt = giochi.punteggi
  const primo = (campo: 'totale' | (typeof CATEGORIE)[number]): string | null => {
    const migliori = [...pt].filter((x) => x[campo] > 0).sort((a, b) => b[campo] - a[campo] || a.nome.localeCompare(b.nome))
    if (campo === 'bingo') migliori.sort((a, b) => (a.primaLinea ?? '9').localeCompare(b.primaLinea ?? '9'))
    return migliori.length ? migliori[0].nome : null
  }
  const vincitori = { totale: primo('totale'), quiz: primo('quiz'), bingo: primo('bingo'), parole: primo('parole'), timbri: primo('timbri'), sfide: primo('sfide') }

  // Foto più votata di ogni giorno (album + sfide); i giorni senza cuori si saltano.
  const candidati: FotoTop[] = album.filter((f) => f.paese && f.giorno)
    .map((f) => ({ id: f.id, paese: f.paese!, giorno: f.giorno!, percorso: f.percorso, sfida: false, autore: f.autore, cuori: f.cuori.length }))
  for (const s of giochi.sfide) {
    const g = giornoDellaFoto(new Date(s.il), impostazioni)
    if (g) candidati.push({ id: s.id, ...g, percorso: s.foto, sfida: true, autore: s.partecipante, cuori: s.cuori.length })
  }
  const top = new Map<string, FotoTop>()
  for (const f of candidati) {
    const k = `${f.paese}-${f.giorno}`
    if (f.cuori > 0 && (!top.has(k) || f.cuori > top.get(k)!.cuori)) top.set(k, f)
  }
  const primoPaese = impostazioni?.ordine === 'mx-ny' ? 'mx' : 'ny'
  const fotoTop = [...top.values()].sort((a, b) => (a.paese === primoPaese ? 0 : 1) - (b.paese === primoPaese ? 0 : 1) || a.giorno - b.giorno)

  // Canzone del viaggio: il titolo proposto più volte, altrimenti il primo.
  const conta = new Map<string, number>()
  for (const b of giochi.brani) conta.set(b.titolo.trim().toLowerCase(), (conta.get(b.titolo.trim().toLowerCase()) ?? 0) + 1)
  const canzone = giochi.brani.length
    ? [...giochi.brani].sort((a, b) => (conta.get(b.titolo.trim().toLowerCase())! - conta.get(a.titolo.trim().toLowerCase())!))[0]
    : null

  // Pagelle: un titolo a testa (prima i leader di categoria), voto dalla classifica.
  const classifica = [...pt].sort((a, b) => b.totale - a.totale || a.nome.localeCompare(b.nome))
  const assegnati = new Map<string, { titolo: string; motivo: string }>()
  const categorieOrdinate = [...CATEGORIE].sort((a, b) =>
    Math.max(0, ...pt.map((x) => x[b])) - Math.max(0, ...pt.map((x) => x[a])))
  for (const c of categorieOrdinate) {
    const chi = [...pt].filter((x) => x[c] > 0 && !assegnati.has(x.id)).sort((a, b) => b[c] - a[c])[0]
    if (chi) assegnati.set(chi.id, TITOLI[c])
  }
  let r = 0
  const pagelle: Pagella[] = classifica.map((x, i) => {
    const t = assegnati.get(x.id) ?? RISERVA[r++ % RISERVA.length]
    return { id: x.id, nome: x.nome, colore: x.colore, ...t, voto: Math.max(6, 10 - i) }
  })

  return {
    kmTerra: Math.round(metri / 1000), kmVolo: KM_VOLO, tappe: voci.length,
    timbri: giochi.timbri.length, luoghiTimbrati: new Set(giochi.timbri.map((t) => t.slug)).size,
    foto: album.length + giochi.sfide.length,
    vincitori, fotoTop, canzone, pagelle,
  }
}
export type Statistiche = ReturnType<typeof statistiche>
