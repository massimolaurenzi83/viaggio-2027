import type { Luogo, VoceElenco } from './tipi'

const LICENZA_LIBERA = /^(cc0|public domain|pd\b|cc[ -]by(-sa)?\b)/i
const LICENZA_VIETATA = /\b(nc|nd)\b|fair use/i

/** Riquadri lat/lng dentro cui devono stare i luoghi di ciascun paese. */
const AREA = {
  ny: { lat: [40.45, 41.0], lng: [-74.3, -73.65] },
  mx: { lat: [17.8, 22.0], lng: [-91.0, -86.6] },
} as const

const testoPieno = (v: unknown) => typeof v === 'string' && v.trim().length > 0

/** Errori in italiano di una scheda luogo; vuoto se è valida. */
export function validaLuogo(dati: unknown, voce?: VoceElenco): string[] {
  const l = (dati ?? {}) as Partial<Luogo> & { fotoWikipedia?: unknown }
  const errori: string[] = []
  const nome = l.slug ?? '?'

  if (voce) {
    if (l.slug !== voce.slug) errori.push(`${nome}: lo slug dovrebbe essere ${voce.slug}`)
    if (l.paese !== voce.paese) errori.push(`${nome}: il paese dovrebbe essere ${voce.paese}`)
    if (l.categoria !== voce.categoria) errori.push(`${nome}: la categoria dovrebbe essere ${voce.categoria}`)
  }

  for (const campo of ['nome', 'zona', 'durata', 'costo', 'descrizione', 'curiosita', 'mappa', 'aurora'] as const) {
    if (!testoPieno(l[campo])) errori.push(`${nome}: manca ${campo}`)
  }
  for (const campo of ['daSapere', 'consigli', 'etichette', 'video'] as const) {
    if (!Array.isArray(l[campo])) errori.push(`${nome}: ${campo} deve essere un elenco`)
  }

  if (!Array.isArray(l.foto) || l.foto.length === 0) errori.push(`${nome}: serve almeno una foto`)
  else l.foto.forEach((f, i) => {
    if (!testoPieno(f.file) || !testoPieno(f.autore) || !testoPieno(f.fonte) || !testoPieno(f.licenza)) {
      errori.push(`${nome}: la foto ${i + 1} deve avere file, autore, licenza e fonte`)
    } else if (!LICENZA_LIBERA.test(f.licenza) || LICENZA_VIETATA.test(f.licenza)) {
      errori.push(`${nome}: la licenza "${f.licenza}" della foto ${i + 1} non è libera`)
    }
  })

  const area = l.paese ? AREA[l.paese] : undefined
  const p = l.posizione
  if (!p || typeof p.lat !== 'number' || typeof p.lng !== 'number') errori.push(`${nome}: manca la posizione`)
  else if (area && (p.lat < area.lat[0] || p.lat > area.lat[1] || p.lng < area.lng[0] || p.lng > area.lng[1])) {
    errori.push(`${nome}: la posizione ${p.lat}, ${p.lng} è fuori dalla zona del viaggio`)
  }

  if (l.categoria === 'luogo' && !l.fuso) errori.push(`${nome}: manca il fuso orario`)
  if (l.fuso && l.paese && (l.fuso === 'America/New_York') !== (l.paese === 'ny')) {
    errori.push(`${nome}: il fuso ${l.fuso} non è del paese ${l.paese}`)
  }

  if (Array.isArray(l.video)) l.video.forEach((v, i) => {
    if (!/^[A-Za-z0-9_-]{11}$/.test(v.id)) errori.push(`${nome}: l'id del video ${i + 1} non è valido`)
  })

  if (l.fotoWikipedia !== undefined) errori.push(`${nome}: foto non ancora scaricate (c'è ancora fotoWikipedia)`)

  return errori
}
