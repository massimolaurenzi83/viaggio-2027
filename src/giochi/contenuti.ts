// Contenuti dei giochi per luogo (src/contenuti/giochi/<slug>.json): quiz, sfida fotografica, brani collegati.
export type Domanda = { domanda: string; risposte: string[]; giusta: number; spiega: string }
export type BranoLuogo = { titolo: string; artista: string; perche: string }
export type GiochiLuogo = { slug: string; quiz: Domanda[]; sfida: string; brani: BranoLuogo[] }

const file = import.meta.glob<GiochiLuogo>('../contenuti/giochi/*.json', { eager: true, import: 'default' })
const perSlug = new Map(Object.values(file).map((g) => [g.slug, g]))
export const giochiPer = (slug: string): GiochiLuogo | undefined => perSlug.get(slug)

/** Link di ricerca su Spotify (nessuna integrazione con l'API, nessun testo di canzoni). */
export const linkSpotify = (b: { titolo: string; artista: string }) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${b.titolo} ${b.artista}`)}`
