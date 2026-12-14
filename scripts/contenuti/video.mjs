// Candidati video per un luogo: primi risultati di YouTube, controllati con oEmbed (esistono e si possono incorporare).
// Sull'HP: node scripts/contenuti/video.mjs "chichen itza documentario" ["chichen itza 4k" ...]
// Stampa righe "id | durata | canale | titolo": chi scrive il contenuto ne sceglie 1–3.
import { estraiVideo } from './youtube.mjs'

const INTESTAZIONI = { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'it-IT,it;q=0.9', Cookie: 'CONSENT=YES+1; SOCS=CAI' }
const ricerche = process.argv.slice(2)
if (!ricerche.length) {
  console.error('Uso: node scripts/contenuti/video.mjs "<ricerca>" ["<ricerca>" ...]')
  process.exit(1)
}

for (const q of ricerche) {
  console.log(`# ${q}`)
  const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, { headers: INTESTAZIONI })
  for (const v of estraiVideo(await r.text(), 6)) {
    const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.id}`)}`)
    console.log(`${o.ok ? '' : '[non incorporabile] '}${v.id} | ${v.durata} | ${v.canale} | ${v.titolo}`)
  }
  await new Promise((ok) => setTimeout(ok, 1000))
}
