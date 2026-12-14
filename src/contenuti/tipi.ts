export type Paese = 'ny' | 'mx'
export type Categoria = 'luogo' | 'cibo'
export type Sezione = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'
export type Fuso = 'America/New_York' | 'America/Cancun' | 'America/Merida'
export type Etichetta = 'in-stagione' | 'sargassum' | 'lontano' | 'orari-da-verificare'

/** file: percorso in public/, es. 'foto/chichen-itza/1.webp' (la versione piccola è '<n>-piccola.webp'). */
export type Foto = { file: string; autore: string; licenza: string; fonte: string }
export type Video = { id: string; titolo: string }

export type VoceElenco = {
  slug: string
  nome: string
  paese: Paese
  categoria: Categoria
  /** Solo Messico: sezione e numero della checklist. */
  sezione?: Sezione
  numero?: number
}

export type Luogo = VoceElenco & {
  zona: string
  durata: string
  costo: string
  /** Solo Messico: tempo di viaggio da Cancún, dalla checklist. */
  daCancun?: string
  descrizione: string
  curiosita: string
  daSapere: string[]
  consigli: string[]
  orari?: string
  biglietti?: { prezzo: string; link?: string; note?: string }
  posizione: { lat: number; lng: number }
  /** Testo per la ricerca su Google Maps. */
  mappa: string
  fuso?: Fuso
  aurora: string
  etichette: Etichetta[]
  foto: Foto[]
  video: Video[]
}
