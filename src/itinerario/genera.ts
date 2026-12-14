// Generatore dell'itinerario: dai voti ai giorni, con mattina/pomeriggio/sera e luoghi vicini nello stesso giorno.
// Funzione pura e deterministica: stessi voti → stesso itinerario. Ogni scelta ha un motivo leggibile.
import type { Luogo, Paese } from '../contenuti/tipi'
import type { RigaClassifica } from '../lib/voti'
import { durataMinuti } from './durata'

export type Momento = 'mattina' | 'pomeriggio' | 'sera'
export type Ritmo = 'rilassato' | 'medio' | 'intenso'
export type Tappa = { slug: string; giorno: number; momento: Momento; ordine: number; motivo: string }
export type Esito = { tappe: Tappa[]; esclusi: { slug: string; perche: string }[]; basi?: { nome: string; giorni: number[] }[]; avvisi: string[] }

const CAPIENZA: Record<Ritmo, number> = { rilassato: 2, medio: 3, intenso: 4 }
const PARTENZA: Record<Paese, { lat: number; lng: number }> = {
  ny: { lat: 40.754, lng: -73.984 }, // Midtown
  mx: { lat: 21.161, lng: -86.851 }, // Cancún
}
const BASI_MX = [
  { nome: 'Cancún', lat: 21.161, lng: -86.851 },
  { nome: 'Holbox', lat: 21.522, lng: -87.379 },
  { nome: 'Playa del Carmen', lat: 20.629, lng: -87.073 },
  { nome: 'Tulum', lat: 20.211, lng: -87.465 },
  { nome: 'Bacalar', lat: 18.677, lng: -88.392 },
  { nome: 'Valladolid', lat: 20.689, lng: -88.201 },
  { nome: 'Mérida', lat: 20.967, lng: -89.624 },
]
const SERALE = /broadway|spettacolo|coco-bongo|times-square/

export type Punto = { lat: number; lng: number }
function km(a: Punto, b: Punto) {
  const r = Math.PI / 180
  const dLat = (b.lat - a.lat) * r
  const dLng = (b.lng - a.lng) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
const centro = (punti: Punto[]): Punto =>
  punti.length ? { lat: punti.reduce((s, p) => s + p.lat, 0) / punti.length, lng: punti.reduce((s, p) => s + p.lng, 0) / punti.length } : { lat: 0, lng: 0 }

type Candidato = { luogo: Luogo; riga: RigaClassifica; peso: number; jolly: boolean; posto: number }

function motivo(r: RigaClassifica): string {
  if (r.jolly.length) return `Jolly di ${r.jolly.join(' e ')}`
  const piace = r.voti.filter((v) => v.valore > 0).length
  const imp = r.imperdibili ? `, ${r.imperdibili} ${r.imperdibili === 1 ? 'imperdibile' : 'imperdibili'}` : ''
  return `${piace} su 5 l'hanno votata${imp} · ${r.punteggio} punti`
}

/** Distribuisce i candidati nei gruppi (uno per giorno) rispettando la capienza; i jolly non restano mai fuori. */
function distribuisci(candidati: Candidato[], centri: Punto[], capienza: number) {
  const gruppi: Candidato[][] = centri.map(() => [])
  const carico = centri.map(() => 0)
  const fuori: Candidato[] = []
  const vicino = (c: Candidato, ammessi: (i: number) => boolean) => {
    let migliore = -1
    for (let i = 0; i < centri.length; i++) {
      if (ammessi(i) && (migliore === -1 || km(c.luogo.posizione, centri[i]) < km(c.luogo.posizione, centri[migliore]))) migliore = i
    }
    return migliore
  }
  // 1) ognuno va nel gruppo più vicino, finché c'è posto
  const rimandati: Candidato[] = []
  for (const c of candidati) {
    const i = vicino(c, () => true)
    if (carico[i] + c.peso <= capienza) { gruppi[i].push(c); carico[i] += c.peso } else rimandati.push(c)
  }
  // 2) chi non ci sta prova il gruppo più vicino con posto; i jolly entrano comunque
  for (const c of rimandati) {
    const i = vicino(c, (g) => carico[g] + c.peso <= capienza)
    if (i >= 0) { gruppi[i].push(c); carico[i] += c.peso }
    else if (c.jolly) { const j = vicino(c, () => true); gruppi[j].push(c); carico[j] += c.peso }
    else fuori.push(c)
  }
  return { gruppi, fuori }
}

export function genera({ paese, giorni, ritmo, classifica, luoghi }: {
  paese: Paese; giorni: number; ritmo: Ritmo; classifica: RigaClassifica[]; luoghi: Luogo[]
}): Esito {
  const perSlug = new Map(luoghi.map((l) => [l.slug, l]))
  const ordineCatalogo = new Map(luoghi.map((l, i) => [l.slug, i]))
  const utili = classifica
    .filter((r) => perSlug.has(r.slug) && (r.jolly.length > 0 || r.punteggio > 0))
    .sort((a, b) =>
      Number(b.jolly.length > 0) - Number(a.jolly.length > 0) || b.punteggio - a.punteggio || b.imperdibili - a.imperdibili ||
      (ordineCatalogo.get(a.slug) ?? 0) - (ordineCatalogo.get(b.slug) ?? 0))
  const crea = (r: RigaClassifica, posto: number): Candidato => {
    const l = perSlug.get(r.slug)!
    return { luogo: l, riga: r, jolly: r.jolly.length > 0, posto, peso: durataMinuti(l.durata) >= 240 ? 2 : 1 }
  }
  const visite = utili.filter((r) => perSlug.get(r.slug)!.categoria === 'luogo').map((r, i) => crea(r, i + 1))
  const cibi = utili.filter((r) => perSlug.get(r.slug)!.categoria === 'cibo').map((r, i) => crea(r, i + 1))
  const capienza = CAPIENZA[ritmo]
  const avvisi: string[] = []
  if (!visite.length && !cibi.length) return { tappe: [], esclusi: [], avvisi, ...(paese === 'mx' ? { basi: [] } : {}) }

  // Semi dei gruppi: il più votato, poi ogni volta il candidato più lontano dai semi già scelti (tra quelli che ci starebbero).
  const k = Math.max(1, Math.min(giorni, visite.length || 1))
  let posto = 0
  const vivaio = visite.filter((c) => (posto += c.peso) <= giorni * capienza * 1.5 || c.jolly)
  const semi: Punto[] = vivaio.length ? [vivaio[0].luogo.posizione] : [PARTENZA[paese]]
  while (semi.length < k && semi.length < vivaio.length) {
    let migliore = vivaio[0]
    let distanza = -1
    for (const c of vivaio) {
      const d = Math.min(...semi.map((s) => km(c.luogo.posizione, s)))
      if (d > distanza) { distanza = d; migliore = c }
    }
    semi.push(migliore.luogo.posizione)
  }

  // Qualche giro di "k-means con capienza": i centri si spostano verso i luoghi assegnati.
  let centri = semi
  let esito = distribuisci(visite, centri, capienza)
  for (let giro = 0; giro < 6; giro++) {
    centri = esito.gruppi.map((g, i) => (g.length ? centro(g.map((c) => c.luogo.posizione)) : centri[i]))
    esito = distribuisci(visite, centri, capienza)
  }
  if (esito.gruppi.some((g) => g.reduce((s, c) => s + c.peso, 0) > capienza)) {
    avvisi.push('Ci sono più jolly di quanti ne stiano nei giorni: qualche giornata è più piena del ritmo scelto.')
  }

  // Ordine dei giorni: un percorso dal punto di partenza (Midtown / Cancún), andando ogni volta al gruppo più vicino.
  const daOrdinare = esito.gruppi.map((g, i) => ({ g, c: g.length ? centro(g.map((x) => x.luogo.posizione)) : centri[i] })).filter((x) => x.g.length)
  const percorso: typeof daOrdinare = []
  let qui: Punto = PARTENZA[paese]
  while (daOrdinare.length) {
    daOrdinare.sort((a, b) => km(qui, a.c) - km(qui, b.c))
    const prossimo = daOrdinare.shift()!
    percorso.push(prossimo)
    qui = prossimo.c
  }

  const tappe: Tappa[] = []
  percorso.forEach(({ g }, i) => {
    const giorno = i + 1
    const ordinati = [...g].sort((a, b) => a.posto - b.posto)
    const sera = ordinati.filter((c) => SERALE.test(c.luogo.slug) || c.luogo.etichette.includes('orari-da-verificare'))
    const giornata = ordinati.filter((c) => !sera.includes(c))
    const primaParte = Math.ceil(giornata.length / 2)
    giornata.forEach((c, j) => tappe.push({ slug: c.luogo.slug, giorno, momento: j < primaParte ? 'mattina' : 'pomeriggio', ordine: j < primaParte ? j : j - primaParte, motivo: motivo(c.riga) }))
    sera.forEach((c, j) => tappe.push({ slug: c.luogo.slug, giorno, momento: 'sera', ordine: j, motivo: motivo(c.riga) }))
  })

  // Cibi: nel giorno con il centro più vicino, al massimo un pranzo e una cena per giorno.
  const esclusi = esito.fuori.map((c) => ({ slug: c.luogo.slug, perche: `Non c'è posto con il ritmo ${ritmo}: è ${c.posto}ª tra i luoghi più votati` }))
  const pasti = new Map<number, number>()
  for (const c of cibi) {
    const giorniLiberi = percorso.map((p, i) => ({ giorno: i + 1, c: p.c })).filter((p) => (pasti.get(p.giorno) ?? 0) < 2)
    if (!giorniLiberi.length) { esclusi.push({ slug: c.luogo.slug, perche: 'Ci sono già un pranzo e una cena in ogni giorno' }); continue }
    giorniLiberi.sort((a, b) => km(c.luogo.posizione, a.c) - km(c.luogo.posizione, b.c))
    const { giorno } = giorniLiberi[0]
    const n = pasti.get(giorno) ?? 0
    pasti.set(giorno, n + 1)
    if (n === 0) {
      for (const t of tappe) if (t.giorno === giorno && t.momento === 'pomeriggio') t.ordine++
      tappe.push({ slug: c.luogo.slug, giorno, momento: 'pomeriggio', ordine: 0, motivo: `A pranzo · ${motivo(c.riga)}` })
    } else {
      const inSera = tappe.filter((t) => t.giorno === giorno && t.momento === 'sera').length
      tappe.push({ slug: c.luogo.slug, giorno, momento: 'sera', ordine: inSera, motivo: `A cena · ${motivo(c.riga)}` })
    }
  }

  tappe.sort((a, b) => a.giorno - b.giorno || ['mattina', 'pomeriggio', 'sera'].indexOf(a.momento) - ['mattina', 'pomeriggio', 'sera'].indexOf(b.momento) || a.ordine - b.ordine)

  if (paese !== 'mx') return { tappe, esclusi, avvisi }
  return { tappe, esclusi, basi: basiDelMessico(percorso.map((p) => p.c)), avvisi }
}

/** Basi per dormire in Messico: per ogni giorno (centro delle sue tappe, null se vuoto) la base più vicina; giorni consecutivi con la stessa base si uniscono. */
export function basiDelMessico(centri: (Punto | null)[]): { nome: string; giorni: number[] }[] {
  const basi: { nome: string; giorni: number[] }[] = []
  centri.forEach((c, i) => {
    if (!c) return
    const base = [...BASI_MX].sort((a, b) => km(c, a) - km(c, b))[0].nome
    const ultima = basi.at(-1)
    if (ultima?.nome === base) ultima.giorni.push(i + 1)
    else basi.push({ nome: base, giorni: [i + 1] })
  })
  return basi
}

/** Centro delle posizioni (null se non ce ne sono). */
export const centroDi = (punti: Punto[]): Punto | null => (punti.length ? centro(punti) : null)
