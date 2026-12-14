// I passi della procedura guidata: una domanda per schermata, con la spiegazione di dove trovare il dato sulla conferma.
import { luogoPerSlug } from '../contenuti/catalogo'
import { aeroporto, codiceVolo, data, dataItaliana, dopoDi, fusoAeroporto, orario, pnr, testo, type Esito, type Finestra } from './valida'

export type Tipo = 'volo' | 'hotel' | 'auto' | 'escursione' | 'biglietto'
export type Campo = 'testo' | 'data' | 'ora' | 'codice' | 'aeroporto' | 'luogo' | 'indirizzo'
export type Passo = {
  chiave: string
  domanda: string
  spiegazione: string
  campo: Campo
  facoltativo?: boolean
  esempio?: string
  /** Controllo del valore; riceve anche le risposte già date (per i confronti tra date). */
  controlla(valore: string, risposte: Record<string, string>, f: Finestra): Esito
}

export const TIPI: { tipo: Tipo; nome: string; descrizione: string }[] = [
  { tipo: 'volo', nome: 'Volo', descrizione: 'Andata, ritorno o volo interno' },
  { tipo: 'hotel', nome: 'Hotel', descrizione: 'Albergo, casa o B&B' },
  { tipo: 'auto', nome: 'Auto', descrizione: 'Noleggio in Messico' },
  { tipo: 'escursione', nome: 'Escursione', descrizione: 'Tour, guida o attività' },
  { tipo: 'biglietto', nome: 'Biglietto', descrizione: 'Ingresso a un luogo' },
]

const opz = (s: string) => testo(s, true)
const codicePrenotazione: Passo = {
  chiave: 'codice', domanda: 'Codice della prenotazione', campo: 'codice', facoltativo: true, esempio: 'es. 4821-XK',
  spiegazione: 'Di solito è in alto nella mail di conferma: "Numero di conferma", "Booking number" o "Confirmation code".',
  controlla: (v) => opz(v),
}

export const PASSI: Record<Tipo, Passo[]> = {
  volo: [
    { chiave: 'compagnia', domanda: 'Con quale compagnia?', campo: 'testo', esempio: 'es. ITA Airways',
      spiegazione: 'È il nome accanto al logo, in alto nella conferma o sulla carta d\'imbarco.', controlla: (v) => testo(v) },
    { chiave: 'codice', domanda: 'Codice del volo', campo: 'codice', esempio: 'es. AZ610',
      spiegazione: 'Sono 2 caratteri della compagnia più dei numeri, accanto al logo o alla parola "Volo" / "Flight".', controlla: (v) => codiceVolo(v) },
    { chiave: 'data', domanda: 'In che giorno parte?', campo: 'data',
      spiegazione: 'La data di partenza del volo, nell\'ora del posto da cui si parte.', controlla: (v, _r, f) => data(v, f) },
    { chiave: 'da', domanda: 'Da quale aeroporto?', campo: 'aeroporto', esempio: 'es. FCO',
      spiegazione: 'Il codice di 3 lettere vicino alla città di partenza (Roma Fiumicino = FCO, New York JFK = JFK).', controlla: (v) => aeroporto(v) },
    { chiave: 'partenza', domanda: 'A che ora parte?', campo: 'ora',
      spiegazione: 'L\'orario di partenza scritto sulla conferma: è sempre l\'ora locale dell\'aeroporto di partenza.', controlla: (v) => orario(v) },
    { chiave: 'a', domanda: 'In quale aeroporto arriva?', campo: 'aeroporto', esempio: 'es. CUN',
      spiegazione: 'Il codice di 3 lettere della città di arrivo (Cancún = CUN, Mérida = MID).', controlla: (v) => aeroporto(v) },
    { chiave: 'arrivo', domanda: 'A che ora arriva?', campo: 'ora',
      spiegazione: 'L\'orario di arrivo, nell\'ora locale dell\'aeroporto di arrivo. Se c\'è "+1" vuol dire il giorno dopo.',
      controlla: (v, r) => {
        const e = orario(v)
        return !e.errore && r.partenza && e.valore < r.partenza ? { ...e, avviso: 'Arriva il giorno dopo? Va bene così, lo segno.' } : e
      } },
    { chiave: 'pnr', domanda: 'Codice di prenotazione (PNR)', campo: 'codice', esempio: 'es. K7M2QX',
      spiegazione: 'Sono 6 caratteri, lettere e numeri: "Codice prenotazione", "Booking reference" o "PNR".', controlla: (v) => pnr(v) },
  ],
  hotel: [
    { chiave: 'nome', domanda: 'Come si chiama?', campo: 'testo', esempio: 'es. Hotel Casa Tulum',
      spiegazione: 'Il nome della struttura, in alto nella conferma di Booking, Airbnb o dell\'hotel.', controlla: (v) => testo(v) },
    { chiave: 'indirizzo', domanda: 'Dov\'è?', campo: 'indirizzo',
      spiegazione: 'Cerca l\'indirizzo scritto nella conferma e tocca quello giusto sulla mappa.', controlla: (v) => testo(v) },
    { chiave: 'checkin', domanda: 'Giorno di arrivo (check-in)', campo: 'data',
      spiegazione: '"Check-in" o "Arrivo" nella conferma.', controlla: (v, _r, f) => data(v, f) },
    { chiave: 'checkout', domanda: 'Giorno di partenza (check-out)', campo: 'data',
      spiegazione: '"Check-out" o "Partenza": il giorno in cui si lascia la camera.',
      controlla: (v, r, f) => { const e = data(v, f); return e.errore || !r.checkin ? e : { ...dopoDi(v, r.checkin, 'Il check-out'), avviso: e.avviso } } },
    codicePrenotazione,
  ],
  auto: [
    { chiave: 'noleggiatore', domanda: 'Con quale noleggio?', campo: 'testo', esempio: 'es. America Car Rental',
      spiegazione: 'Il nome della ditta di noleggio, in alto nel voucher.', controlla: (v) => testo(v) },
    { chiave: 'ritiro', domanda: 'Dove si ritira?', campo: 'testo', esempio: 'es. Aeroporto di Cancún, Terminal 3',
      spiegazione: '"Pick-up" o "Ritiro" nel voucher.', controlla: (v) => testo(v) },
    { chiave: 'dataRitiro', domanda: 'Giorno del ritiro', campo: 'data', spiegazione: 'La data accanto a "Pick-up".', controlla: (v, _r, f) => data(v, f) },
    { chiave: 'oraRitiro', domanda: 'Ora del ritiro', campo: 'ora', spiegazione: 'L\'ora accanto a "Pick-up".', controlla: (v) => orario(v) },
    { chiave: 'dataRiconsegna', domanda: 'Giorno della riconsegna', campo: 'data', spiegazione: 'La data accanto a "Drop-off" o "Riconsegna".',
      controlla: (v, r, f) => { const e = data(v, f); return e.errore || !r.dataRitiro || v === r.dataRitiro ? e : { ...dopoDi(v, r.dataRitiro, 'La riconsegna'), avviso: e.avviso } } },
    { chiave: 'oraRiconsegna', domanda: 'Ora della riconsegna', campo: 'ora', spiegazione: 'L\'ora accanto a "Drop-off".', controlla: (v) => orario(v) },
    codicePrenotazione,
  ],
  escursione: [
    { chiave: 'nome', domanda: 'Che escursione è?', campo: 'testo', esempio: 'es. Nuoto con gli squali balena',
      spiegazione: 'Il titolo dell\'attività nella conferma (GetYourGuide, Viator o l\'agenzia).', controlla: (v) => testo(v) },
    { chiave: 'luogo', domanda: 'È collegata a un luogo dell\'app?', campo: 'luogo', facoltativo: true,
      spiegazione: 'Se sì, sceglilo: la tappa nell\'itinerario si blocca su quell\'orario. Se no, vai avanti.', controlla: (v) => opz(v) },
    { chiave: 'data', domanda: 'In che giorno?', campo: 'data', spiegazione: 'La data dell\'attività.', controlla: (v, _r, f) => data(v, f) },
    { chiave: 'ora', domanda: 'A che ora?', campo: 'ora', spiegazione: 'L\'orario di inizio o di ritrovo.', controlla: (v) => orario(v) },
    { chiave: 'incontro', domanda: 'Punto d\'incontro', campo: 'testo', facoltativo: true, esempio: 'es. Hall dell\'hotel',
      spiegazione: '"Meeting point" o "Punto d\'incontro" nella conferma.', controlla: (v) => opz(v) },
    codicePrenotazione,
  ],
  biglietto: [
    { chiave: 'luogo', domanda: 'Per quale luogo?', campo: 'luogo',
      spiegazione: 'Scegli il luogo: sulla sua scheda comparirà "Già pagato".', controlla: (v) => testo(v) },
    { chiave: 'data', domanda: 'Per che giorno?', campo: 'data', spiegazione: 'La data scritta sul biglietto.', controlla: (v, _r, f) => data(v, f) },
    { chiave: 'ora', domanda: 'Con orario?', campo: 'ora', facoltativo: true,
      spiegazione: 'Se il biglietto ha un orario d\'ingresso (es. Empire State 19:30) scrivilo; se no vai avanti.',
      controlla: (v) => (v.trim() ? orario(v) : { valore: '' }) },
    codicePrenotazione,
  ],
}

export type Normalizzato = { dati: Record<string, string>; errori: Record<string, string>; avvisi: Record<string, string>; fuso?: string }

/** Controlla e normalizza tutte le risposte di un tipo; il fuso viene dall'aeroporto d'arrivo o dal luogo collegato. */
export function normalizza(tipo: Tipo, risposte: Record<string, string>, f: Finestra): Normalizzato {
  const dati: Record<string, string> = {}
  const errori: Record<string, string> = {}
  const avvisi: Record<string, string> = {}
  for (const p of PASSI[tipo]) {
    const e = p.controlla(risposte[p.chiave] ?? '', { ...risposte, ...dati }, f)
    dati[p.chiave] = e.valore
    if (e.errore) errori[p.chiave] = e.errore
    if (e.avviso) avvisi[p.chiave] = e.avviso
  }
  const fuso = tipo === 'volo' ? fusoAeroporto(dati.a ?? '') : dati.luogo ? luogoPerSlug(dati.luogo)?.fuso : undefined
  return { dati, errori, avvisi, fuso }
}

const ETICHETTE: Record<string, string> = {
  compagnia: 'Compagnia', codice: 'Codice', data: 'Data', da: 'Da', partenza: 'Partenza', a: 'A', arrivo: 'Arrivo', pnr: 'PNR',
  nome: 'Nome', indirizzo: 'Indirizzo', checkin: 'Check-in', checkout: 'Check-out', noleggiatore: 'Noleggio', ritiro: 'Ritiro',
  dataRitiro: 'Giorno ritiro', oraRitiro: 'Ora ritiro', dataRiconsegna: 'Giorno riconsegna', oraRiconsegna: 'Ora riconsegna',
  luogo: 'Luogo', ora: 'Ora', incontro: 'Punto d\'incontro',
}

/** Righe del riepilogo finale, con date all'italiana e il nome del luogo al posto dello slug. */
export function riepilogo(tipo: Tipo, dati: Record<string, string>): { chiave: string; etichetta: string; valore: string }[] {
  return PASSI[tipo].filter((p) => dati[p.chiave]).map((p) => {
    const v = dati[p.chiave]
    const valore = p.campo === 'data' ? dataItaliana(v) : p.campo === 'luogo' ? luogoPerSlug(v)?.nome ?? v : v
    return { chiave: p.chiave, etichetta: ETICHETTE[p.chiave] ?? p.chiave, valore }
  })
}

/** Titolo breve di una prenotazione per liste e registro ("Volo AZ610", "Hotel Casa Tulum"). */
export function titolo(tipo: Tipo, dati: Record<string, string>): string {
  switch (tipo) {
    case 'volo': return `Volo ${dati.codice ?? ''} ${dati.da ?? ''} → ${dati.a ?? ''}`.trim()
    case 'hotel': return `Hotel ${dati.nome ?? ''}`.trim()
    case 'auto': return `Auto ${dati.noleggiatore ?? ''}`.trim()
    case 'escursione': return dati.nome ?? 'Escursione'
    case 'biglietto': return `Biglietto ${luogoPerSlug(dati.luogo ?? '')?.nome ?? ''}`.trim()
  }
}
