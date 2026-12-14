import type { Luogo } from '../contenuti/tipi'

const base: Pick<Luogo, 'descrizione' | 'curiosita' | 'daSapere' | 'consigli' | 'etichette' | 'video'> = {
  descrizione: 'Descrizione breve.', curiosita: 'Una curiosità.', daSapere: ['Un fatto storico.'], consigli: ['Un consiglio pratico.'],
  etichette: [], video: [],
}

export const EMPIRE: Luogo = {
  ...base, slug: 'empire-state-building', nome: 'Empire State Building', paese: 'ny', categoria: 'luogo',
  zona: 'Midtown', durata: '2 ore', costo: '~45 $', posizione: { lat: 40.7484, lng: -73.9857 }, mappa: 'Empire State Building, New York',
  fuso: 'America/New_York', aurora: 'King Kong ci è salito senza biglietto.', orari: '9:00–24:00',
  biglietti: { prezzo: '~45 $ a testa', link: 'https://www.esbnyc.com', note: 'Meglio al tramonto.' },
  foto: [
    { file: 'foto/empire-state-building/1.webp', autore: 'Anna Bianchi', licenza: 'CC BY-SA 4.0', fonte: 'https://commons.wikimedia.org/wiki/File:Esb.jpg' },
    { file: 'foto/empire-state-building/2.webp', autore: 'Luca Verdi', licenza: 'CC0', fonte: 'https://commons.wikimedia.org/wiki/File:Esb2.jpg' },
  ],
  video: [{ id: 'abcdefghijk', titolo: 'Empire State in 4K' }],
}

export const PIZZA: Luogo = {
  ...base, slug: 'pizza', nome: 'Pizza newyorkese', paese: 'ny', categoria: 'cibo',
  zona: 'Ovunque', durata: '30 min', costo: '~5 $ a trancio', posizione: { lat: 40.73, lng: -73.99 }, mappa: "Joe's Pizza, New York",
  aurora: 'Si piega a metà, come nei film.',
  foto: [{ file: 'foto/pizza/1.webp', autore: 'Mario Rossi', licenza: 'CC BY 2.0', fonte: 'https://commons.wikimedia.org/wiki/File:Pizza.jpg' }],
}

export const SUYTUN: Luogo = {
  ...base, slug: 'cenote-suytun', nome: 'Cenote Suytun', paese: 'mx', categoria: 'luogo', sezione: 'D', numero: 27,
  zona: 'Valladolid', durata: '1 ora', costo: '~10 €', daCancun: '2 h', posizione: { lat: 20.7, lng: -88.15 }, mappa: 'Cenote Suytun, Valladolid',
  fuso: 'America/Merida', aurora: 'La foto col raggio di luce: verso mezzogiorno.', etichette: ['in-stagione'],
  foto: [{ file: 'foto/cenote-suytun/1.webp', autore: 'Pia Neri', licenza: 'CC BY-SA 3.0', fonte: 'https://commons.wikimedia.org/wiki/File:Suytun.jpg' }],
}

export const TUTTI = [EMPIRE, PIZZA, SUYTUN]
