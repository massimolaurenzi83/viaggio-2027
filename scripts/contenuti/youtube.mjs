// Funzioni pure per leggere i risultati di ricerca di YouTube (testate in youtube.test.mjs).

function datiIniziali(html) {
  const inizio = html.indexOf('var ytInitialData = ')
  if (inizio < 0) return null
  const da = inizio + 'var ytInitialData = '.length
  const fine = html.indexOf(';</script>', da)
  try {
    return JSON.parse(html.slice(da, fine))
  } catch {
    return null
  }
}

function* renderer(nodo) {
  if (!nodo || typeof nodo !== 'object') return
  if (nodo.videoRenderer) yield nodo.videoRenderer
  for (const v of Object.values(nodo)) yield* renderer(v)
}

/** I primi n video della pagina dei risultati: { id, titolo, canale, durata }. */
export function estraiVideo(html, n) {
  const dati = datiIniziali(html)
  if (!dati) return []
  const video = []
  for (const r of renderer(dati)) {
    if (!r.videoId) continue
    video.push({
      id: r.videoId,
      titolo: r.title?.runs?.map((x) => x.text).join('') ?? '',
      canale: r.ownerText?.runs?.[0]?.text ?? '',
      durata: r.lengthText?.simpleText ?? '',
    })
    if (video.length >= n) break
  }
  return video
}
