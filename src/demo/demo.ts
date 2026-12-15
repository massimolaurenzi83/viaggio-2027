// Modalità dimostrativa (solo con VITE_DEMO=1, mai nella build pubblicata): tutto in memoria, niente Supabase.
// Serve per le schermate di controllo e per provare l'app senza database. Ciccio è l'utente; gli altri 4 hanno già votato.
import { LUOGHI, luogoPerSlug } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import type { ClientSessione } from '../lib/sessione'
import type { ApiConAscolto } from '../lib/ApiVotiContext'
import type { ApiItinerarioConAscolto } from '../lib/ApiItinerarioContext'
import type { Avanzamento, RigaClassifica, StatoPronti, StatoVoto, Valore } from '../lib/voti'
import type { Attivita, Impostazioni, Voce } from '../lib/itinerario'
import { genera, type Momento, type Tappa } from '../itinerario/genera'
import type { ApiPrenotazioniConAscolto } from '../lib/ApiPrenotazioniContext'
import type { Prenotazione } from '../lib/prenotazioni'
import type { ApiGiochiConAscolto } from '../lib/ApiGiochiContext'
import { STATO_VUOTO, type StatoGiochi } from '../lib/giochi'
import { linee, PUNTI } from '../giochi/regole'

type Persona = { id: string; nome: string; colore: string; avatar: string | null; isAdmin: boolean }
const PERSONE: Persona[] = [
  { id: 'p1', nome: 'Ciccio', colore: '#FF4FA0', avatar: 'plane', isAdmin: true },
  { id: 'p2', nome: 'Caterina', colore: '#FFB13B', avatar: 'heart', isAdmin: false },
  { id: 'p3', nome: 'Biagio', colore: '#28E0C8', avatar: 'compass', isAdmin: false },
  { id: 'p4', nome: 'Vanessa', colore: '#8A5CFF', avatar: 'sun', isAdmin: false },
  { id: 'p5', nome: 'Aurora', colore: '#3DA9FF', avatar: 'music', isAdmin: false },
]
const IO = PERSONE[0]

// Voti finti ma stabili: un numero pseudo-casuale per persona e luogo.
function caso(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 2 ** 32 }
const voti = new Map<string, Map<string, Valore>>(PERSONE.map((p) => [p.id, new Map()]))
for (const l of LUOGHI) {
  for (const p of PERSONE.slice(1)) {
    if (l.paese === 'mx' && caso(p.id + 'mx' + l.slug) < 0.6) continue
    const r = caso(p.id + l.slug)
    voti.get(p.id)!.set(l.slug, (r < 0.12 ? 0 : r > 0.9 ? 6 : 1 + Math.floor(r * 5)) as Valore)
  }
}
LUOGHI.filter((l) => l.paese === 'ny').slice(0, Math.ceil(LUOGHI.filter((l) => l.paese === 'ny').length / 2))
  .forEach((l) => voti.get(IO.id)!.set(l.slug, (1 + Math.floor(caso('c' + l.slug) * 5)) as Valore))
const jolly = new Map<string, Partial<Record<Paese, string>>>([['p5', { ny: LUOGHI.find((l) => l.paese === 'ny')?.slug }]])
const stato: StatoVoto = { votoSegreto: false, votazioneAperta: true, sbloccata: { ny: true, mx: true } }
const profilo = { avatar: IO.avatar, colore: IO.colore, preferenze: {} as Record<string, unknown>, trailerVisto: true }

const ascoltatoriVoti = new Set<() => void>()
const avvisaVoti = () => ascoltatoriVoti.forEach((f) => f())

function classifica(paese: Paese): RigaClassifica[] {
  return LUOGHI.filter((l) => l.paese === paese).map((l, ordine) => {
    const dati = PERSONE.flatMap((p) => { const v = voti.get(p.id)!.get(l.slug); return v === undefined ? [] : [{ nome: p.nome, valore: v }] })
    return {
      slug: l.slug, categoria: l.categoria, ordine,
      punteggio: dati.reduce((s, d) => s + d.valore, 0), imperdibili: dati.filter((d) => d.valore === 6).length, votanti: dati.length,
      jolly: PERSONE.filter((p) => jolly.get(p.id)?.[paese] === l.slug).map((p) => p.nome), voti: dati,
    }
  }).sort((a, b) => b.punteggio - a.punteggio || b.imperdibili - a.imperdibili || a.ordine - b.ordine)
    .map(({ ordine: _o, ...r }) => r)
}

export const clientDemo: ClientSessione = {
  auth: { getSession: async () => ({ data: { session: {} }, error: null }), signInAnonymously: async () => ({ error: null }) },
  rpc: async (funzione) => {
    if (funzione === 'chi_sono' || funzione === 'redeem_invite') {
      return { data: [{ id: IO.id, nome: IO.nome, colore: profilo.colore, is_admin: true, avatar: profilo.avatar, preferenze: profilo.preferenze, trailer_visto: profilo.trailerVisto }], error: null }
    }
    return { data: null, error: { message: `demo: ${funzione} non disponibile` } }
  },
}

/** Pronti a partire in memoria. */
const pronti = { voci: new Set<string>(['passaporto', 'gruppo-adattatori']), mie: [] as { id: number; testo: string; fatta: boolean }[] }
export const apiVotiDemo: ApiConAscolto = {
  vota: async (slug, valore) => { voti.get(IO.id)!.set(slug, valore); avvisaVoti() },
  togliVoto: async (slug) => { voti.get(IO.id)!.delete(slug); avvisaVoti() },
  usaJolly: async (slug) => { const l = luogoPerSlug(slug); if (l) jolly.set(IO.id, { ...jolly.get(IO.id), [l.paese]: slug }); avvisaVoti() },
  togliJolly: async (paese) => { const j = { ...jolly.get(IO.id) }; delete j[paese]; jolly.set(IO.id, j); avvisaVoti() },
  mieiJolly: async () => ({ ...jolly.get(IO.id) }),
  mieiVoti: async () => new Map(voti.get(IO.id)!),
  avanzamento: async (): Promise<Avanzamento[]> => PERSONE.map((p) => {
    const conta = (paese: Paese) => {
      const tutti = LUOGHI.filter((l) => l.paese === paese)
      return { votati: tutti.filter((l) => voti.get(p.id)!.has(l.slug)).length, totale: tutti.length }
    }
    return { id: p.id, nome: p.nome, colore: p.id === IO.id ? profilo.colore : p.colore, avatar: p.id === IO.id ? profilo.avatar : p.avatar, ny: conta('ny'), mx: conta('mx') }
  }),
  classifica: async (paese) => classifica(paese),
  stato: async () => ({ ...stato, sbloccata: { ...stato.sbloccata } }),
  impostaVoto: async (segreto, aperta) => { stato.votoSegreto = segreto; stato.votazioneAperta = aperta; avvisaVoti() },
  attivaLuogo: async () => {},
  disattivati: async () => new Set<string>(),
  luoghiAdmin: async () => LUOGHI.map((l) => ({ slug: l.slug, paese: l.paese, categoria: l.categoria, attivo: true })),
  salvaProfilo: async (p) => { Object.assign(profilo, p) },
  mioConsiglio: async () => '/consiglio/film-adulti-01',
  pronti: async (): Promise<StatoPronti> => ({
    mie_voci: [...pronti.voci].filter((v) => !v.startsWith('gruppo-')),
    gruppo: [...pronti.voci].filter((v) => v.startsWith('gruppo-')).map((voce) => ({ voce, chi: IO.nome })),
    mie: pronti.mie.map((m) => ({ ...m })),
    persone: PERSONE.map((p, i) => p.id === IO.id
      ? { id: p.id, nome: p.nome, avatar: profilo.avatar, colore: profilo.colore, voci: [...pronti.voci].filter((v) => !v.startsWith('gruppo-')).length, mie: pronti.mie.length, mie_fatte: pronti.mie.filter((m) => m.fatta).length }
      : { id: p.id, nome: p.nome, avatar: p.avatar, colore: p.colore, voci: [3, 8, 1, 5][i % 4], mie: 0, mie_fatte: 0 }),
  }),
  segnaPronto: async (voce, fatta) => { if (fatta) pronti.voci.add(voce); else pronti.voci.delete(voce) },
  aggiungiMia: async (testo) => { const id = pronti.mie.length + 1; pronti.mie.push({ id, testo, fatta: false }); return id },
  segnaMia: async (id, fatta) => { const m = pronti.mie.find((x) => x.id === id); if (m) m.fatta = fatta },
  togliMia: async (id) => { pronti.mie = pronti.mie.filter((x) => x.id !== id) },
  ascolta: (f) => { ascoltatoriVoti.add(f); return () => ascoltatoriVoti.delete(f) },
}

// Itinerario in memoria, con New York già generato e due modifiche degli altri nel registro.
const impostazioni: Impostazioni = { dataInizio: '2027-08-15', ritmo: 'medio', ordine: 'ny-mx', generato: {} }
let voci: Voce[] = []
const registro: Attivita[] = []
let prossimoId = 1
const ascoltatoriIt = new Set<(a?: Attivita) => void>()
const nomeDi = (slug: string) => luogoPerSlug(slug)?.nome ?? slug
function registra(chi: Persona, tipo: string, testo: string, quando = new Date()) {
  const a: Attivita = { id: prossimoId++, chi: chi.id, quando: quando.toISOString(), tipo, testo, annullata: false }
  registro.unshift(a)
  ascoltatoriIt.forEach((f) => f(a))
  return a
}
function metti(paese: Paese, tappe: Tappa[], chi: Persona) {
  voci = [...voci.filter((v) => v.paese !== paese), ...tappe.map((t, i) => ({ ...t, id: `${paese}-${i}-${t.slug}`, paese, aggiornatoDa: chi.id }))]
}
{
  const ny = genera({ paese: 'ny', giorni: 4, ritmo: 'medio', classifica: classifica('ny'), luoghi: LUOGHI.filter((l) => l.paese === 'ny') })
  metti('ny', ny.tappe, IO)
  impostazioni.generato.ny = { il: new Date().toISOString(), voti: Object.fromEntries(classifica('ny').map((r) => [r.slug, r.punteggio])) }
  registra(IO, 'genera', "Ciccio ha generato l'itinerario di New York", new Date(Date.now() - 3 * 3600_000))
  const v = voci.find((x) => x.giorno === 2)
  if (v) registra(PERSONE[3], 'sposta', `Vanessa ha spostato ${nomeDi(v.slug)} a lunedì pomeriggio`, new Date(Date.now() - 40 * 60_000))
}

export const apiItinerarioDemo: ApiItinerarioConAscolto = {
  impostazioni: async () => structuredClone(impostazioni),
  voci: async () => voci.map((v) => ({ ...v })),
  attivita: async () => registro.map((a) => ({ ...a })),
  salva: async (paese, tappe, punteggi) => {
    metti(paese, tappe, IO)
    impostazioni.generato[paese] = { il: new Date().toISOString(), voti: punteggi }
    return registra(IO, 'genera', `Ciccio ha generato l'itinerario di ${paese === 'ny' ? 'New York' : 'Messico'}`)
  },
  sposta: async (id, giorno, momento: Momento, ordine) => {
    const v = voci.find((x) => x.id === id)
    if (!v) throw new Error('tappa inesistente')
    voci.filter((x) => x.paese === v.paese && x.giorno === giorno && x.momento === momento && x.ordine >= ordine).forEach((x) => x.ordine++)
    Object.assign(v, { giorno, momento, ordine })
    return registra(IO, 'sposta', `Ciccio ha spostato ${nomeDi(v.slug)} al giorno ${giorno}, ${momento}`)
  },
  riordina: async (paese, giorno, momento, ids) => {
    ids.forEach((id, i) => { const v = voci.find((x) => x.id === id); if (v) v.ordine = i })
    return registra(IO, 'riordina', `Ciccio ha cambiato l'ordine del giorno ${giorno}, ${momento}`)
  },
  togli: async (id) => {
    const v = voci.find((x) => x.id === id)
    voci = voci.filter((x) => x.id !== id)
    return registra(IO, 'togli', `Ciccio ha tolto ${nomeDi(v?.slug ?? '')}`)
  },
  aggiungi: async (paese, slug, giorno, momento) => {
    const id = `${paese}-agg-${slug}`
    voci.push({ id, paese, slug, giorno, momento, ordine: 99, motivo: 'Aggiunto da Ciccio', aggiornatoDa: IO.id })
    registra(IO, 'aggiungi', `Ciccio ha aggiunto ${nomeDi(slug)} al giorno ${giorno}`)
    return id
  },
  annulla: async (id) => {
    const a = registro.find((x) => x.id === id)
    if (a) a.annullata = true
    return registra(IO, 'annulla', `Ciccio ha annullato: ${a?.testo ?? ''}`)
  },
  impostaViaggio: async (dataInizio, ritmo, ordine) => {
    Object.assign(impostazioni, { dataInizio, ritmo, ordine })
    return registra(IO, 'viaggio', `Ciccio ha impostato la partenza al ${dataInizio.split('-').reverse().join('/')}, ritmo ${ritmo}`)
  },
  ascolta: (f) => { ascoltatoriIt.add(f); return () => ascoltatoriIt.delete(f) },
}

// Prenotazioni in memoria: il volo di andata già inserito da Biagio.
let prenotazioni: Prenotazione[] = [{
  id: 'b1', tipo: 'volo', titolo: 'Volo AZ610 FCO → JFK', data: '2027-08-15', fuso: 'America/New_York', slug: null, allegato: null, creatoDa: 'p3',
  dati: { compagnia: 'ITA Airways', codice: 'AZ610', data: '2027-08-15', da: 'FCO', partenza: '10:30', a: 'JFK', arrivo: '14:05', pnr: 'K7M2QX' },
}]
const ascoltatoriPren = new Set<() => void>()
export const apiPrenotazioniDemo: ApiPrenotazioniConAscolto = {
  lista: async () => [...prenotazioni].sort((a, b) => a.data.localeCompare(b.data)),
  salva: async (p) => {
    const id = p.id ?? `b${Date.now()}`
    prenotazioni = [...prenotazioni.filter((x) => x.id !== id), { id, tipo: p.tipo, titolo: p.titolo, dati: p.dati, data: p.data, fuso: p.fuso ?? null, slug: p.slug ?? null, allegato: p.allegato ?? null, creatoDa: IO.id }]
    registra(IO, 'prenota', `Ciccio ha aggiunto ${p.titolo}`)
    ascoltatoriPren.forEach((f) => f())
    return id
  },
  togli: async (id) => { prenotazioni = prenotazioni.filter((x) => x.id !== id); ascoltatoriPren.forEach((f) => f()) },
  caricaAllegato: async (f) => URL.createObjectURL(f),
  linkAllegato: async (percorso) => percorso,
  ascolta: (f) => { ascoltatoriPren.add(f); return () => ascoltatoriPren.delete(f) },
}

// Giochi (demo): stato in memoria con qualche timbro degli altri; i punti si calcolano come nel database.
const giochi: StatoGiochi = { ...STATO_VUOTO }
giochi.timbri = [
  { partecipante: 'p5', slug: 'empire-state-building', vicino: true, il: '2027-08-16T14:00:00Z' },
  { partecipante: 'p5', slug: 'central-park', vicino: true, il: '2027-08-16T19:00:00Z' },
  { partecipante: 'p3', slug: 'empire-state-building', vicino: false, il: '2027-08-16T14:05:00Z' },
  { partecipante: IO.id, slug: 'empire-state-building', vicino: true, il: '2027-08-16T14:02:00Z' },
]
giochi.parole = [{ partecipante: 'p5', parola: 'en-awesome', confermatoDa: 'p2' }]
const ascoltatoriGiochi = new Set<() => void>()
const avvisaGiochi = () => ascoltatoriGiochi.forEach((f) => f())
function puntiDemo(): StatoGiochi['punteggi'] {
  return PERSONE.map((p) => {
    const timbri = PUNTI.timbro * giochi.timbri.filter((t) => t.partecipante === p.id).length
    const quiz = PUNTI.quiz * giochi.risposte.filter((r) => r.partecipante === p.id && r.giusta).length
    const sfide = giochi.sfide.filter((s) => s.partecipante === p.id).reduce((n, s) => n + PUNTI.sfida + PUNTI.cuore * s.cuori.length, 0)
    const parole = PUNTI.parola * giochi.parole.filter((w) => w.partecipante === p.id && w.confermatoDa).length
    const bingo = PUNTI.linea * linee(giochi.segni.filter((s) => s.partecipante === p.id).map((s) => s.casella)).length
    return { id: p.id, nome: p.nome, colore: p.colore, timbri, quiz, sfide, parole, bingo, totale: timbri + quiz + sfide + parole + bingo, primaLinea: bingo ? new Date().toISOString() : null }
  }).sort((a, b) => b.totale - a.totale || a.nome.localeCompare(b.nome))
}
const cambia = (f: () => void) => async () => { f(); avvisaGiochi() }
export const apiGiochiDemo: ApiGiochiConAscolto = {
  stato: async () => ({ ...giochi, punteggi: puntiDemo() }),
  checkIn: async (slug, vicino) => cambia(() => {
    if (!giochi.timbri.some((t) => t.partecipante === IO.id && t.slug === slug)) giochi.timbri = [...giochi.timbri, { partecipante: IO.id, slug, vicino, il: new Date().toISOString() }]
  })(),
  rispondiQuiz: async (slug, domanda, giusta) => cambia(() => {
    if (!giochi.risposte.some((r) => r.partecipante === IO.id && r.slug === slug && r.domanda === domanda)) giochi.risposte = [...giochi.risposte, { partecipante: IO.id, slug, domanda, giusta }]
  })(),
  inviaSfida: async (slug, foto) => {
    const id = `s${Date.now()}`
    giochi.sfide = [...giochi.sfide.filter((s) => !(s.partecipante === IO.id && s.slug === slug)), { id, partecipante: IO.id, slug, foto: URL.createObjectURL(foto), il: new Date().toISOString(), cuori: [] }]
    avvisaGiochi()
    return id
  },
  linkFoto: async (p) => p,
  cuoreSfida: async (id) => cambia(() => {
    giochi.sfide = giochi.sfide.map((s) => s.id !== id ? s : { ...s, cuori: s.cuori.includes(IO.id) ? s.cuori.filter((c) => c !== IO.id) : [...s.cuori, IO.id] })
  })(),
  hoUsato: async (parola) => cambia(() => {
    if (!giochi.parole.some((w) => w.partecipante === IO.id && w.parola === parola)) giochi.parole = [...giochi.parole, { partecipante: IO.id, parola, confermatoDa: null }]
  })(),
  confermaParola: async (chi, parola) => cambia(() => { giochi.parole = giochi.parole.map((w) => w.partecipante === chi && w.parola === parola ? { ...w, confermatoDa: IO.id } : w) })(),
  cartellaBingo: async (caselle) => {
    const c = giochi.cartelle.find((x) => x.partecipante === IO.id)
    if (c) return c.caselle
    giochi.cartelle = [...giochi.cartelle, { partecipante: IO.id, caselle }]
    return caselle
  },
  segnaBingo: async (casella, segnato) => cambia(() => {
    giochi.segni = giochi.segni.filter((s) => !(s.partecipante === IO.id && s.casella === casella))
    if (segnato) giochi.segni = [...giochi.segni, { partecipante: IO.id, casella }]
  })(),
  proponiBrano: async (b) => cambia(() => { giochi.brani = [...giochi.brani, { ...b, id: `br${Date.now()}`, partecipante: IO.id }] })(),
  togliBrano: async (id) => cambia(() => { giochi.brani = giochi.brani.filter((b) => b.id !== id) })(),
  impostaPlaylist: async (paese, giorno, link) => cambia(() => {
    giochi.playlist = [...giochi.playlist.filter((p) => !(p.paese === paese && p.giorno === giorno)), ...(link ? [{ paese, giorno, link }] : [])]
  })(),
  ascolta: (f) => { ascoltatoriGiochi.add(f); return () => ascoltatoriGiochi.delete(f) },
}

// Album dimostrativo: foto del catalogo come se le avessero scattate i compagni.
import type { ApiAlbumConAscolto } from '../lib/ApiAlbumContext'
import type { Foto } from '../lib/album'
const ascoltatoriAlbum = new Set<() => void>()
let album: Foto[] = [
  { id: 'a1', autore: PERSONE[1].id, percorso: 'foto/empire-state-building/1.webp', paese: 'ny', giorno: 1, slug: 'empire-state-building', scattataIl: '2027-08-15T23:30:00Z', statoHp: 'inviato', cuori: [IO.id] },
  { id: 'a2', autore: IO.id, percorso: 'foto/chichen-itza/2.webp', paese: 'mx', giorno: 3, slug: 'chichen-itza', scattataIl: '2027-08-21T15:00:00Z', statoHp: 'attesa', cuori: [] },
  { id: 'a3', autore: PERSONE[2].id, percorso: 'foto/chichen-itza/3.webp', paese: 'mx', giorno: 3, slug: 'chichen-itza', scattataIl: '2027-08-21T16:00:00Z', statoHp: 'inviato', cuori: [IO.id, PERSONE[1].id] },
]
const avvisaAlbum = () => ascoltatoriAlbum.forEach((f) => f())
export const apiAlbumDemo: ApiAlbumConAscolto = {
  lista: async () => album,
  carica: async (b, i) => { const id = `a${Date.now()}`; album = [{ id, autore: IO.id, percorso: URL.createObjectURL(b), ...i, statoHp: 'attesa', cuori: [] }, ...album]; avvisaAlbum(); return id },
  links: async (p) => Object.fromEntries(p.map((x) => [x, x.startsWith('blob:') ? x : import.meta.env.BASE_URL + x])),
  cuore: async (id) => { album = album.map((f) => f.id !== id ? f : { ...f, cuori: f.cuori.includes(IO.id) ? f.cuori.filter((c) => c !== IO.id) : [...f.cuori, IO.id] }); avvisaAlbum() },
  togli: async (f) => { album = album.filter((x) => x.id !== f.id); avvisaAlbum() },
  segnaOriginale: async () => {},
  spazio: async () => 312_000_000,
  ascolta: (f) => { ascoltatoriAlbum.add(f); return () => ascoltatoriAlbum.delete(f) },
}
