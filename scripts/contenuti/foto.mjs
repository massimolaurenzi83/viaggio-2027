// Scarica da Wikimedia Commons le foto di un luogo, le riduce in WebP e scrive i crediti nel suo JSON.
// Si esegue sull'HP (rete + sharp):
//   node scripts/contenuti/foto.mjs <slug>
//       usa "fotoWikipedia" del JSON: titoli di voci della Wikipedia inglese (es. ["Chichen Itza", "El Castillo, Chichen Itza"]).
//       Prende le foto usate in quelle voci (scelte dai redattori), tiene quelle su Commons con licenza libera
//       e mette prima le premiate (Featured / Quality), poi l'immagine principale della voce, poi le altre nell'ordine della voce.
//   node scripts/contenuti/foto.mjs <slug> "File:A.jpg" "File:B.jpg"
//       usa proprio quelle foto, in quell'ordine.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { creditoDaImageinfo, scegliCandidati } from './commons.mjs'

const COMMONS = 'https://commons.wikimedia.org/w/api.php'
const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php'
const INTESTAZIONI = { 'User-Agent': 'viaggio-2027-app/1.0 (app di viaggio personale, uso non commerciale)' }
const FEATURED = 'Category:Featured pictures on Wikimedia Commons'
const QUALITY = 'Category:Quality images'
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

async function chiedi(api, parametri, tentativo = 1) {
  const url = new URL(api)
  for (const [k, v] of Object.entries({ format: 'json', formatversion: '1', maxlag: '5', ...parametri })) url.searchParams.set(k, v)
  const r = await fetch(url, { headers: INTESTAZIONI })
  const dati = r.ok ? await r.json() : { error: { code: `http-${r.status}`, info: r.statusText } }
  if (!dati.error) return dati
  // Wikimedia a volte è occupata o chiede di rallentare: si riprova con attese crescenti.
  if (tentativo < 6 && /busy|maxlag|ratelimit|http-429|http-5/.test(dati.error.code)) {
    await pausa(4000 * tentativo)
    return chiedi(api, parametri, tentativo + 1)
  }
  throw new Error(`Wikimedia: ${dati.error.code} – ${dati.error.info}`)
}

/** Dati Commons (imageinfo + premi) dei file indicati, nell'ordine dato. */
async function infoCommons(titoli) {
  const pagine = new Map()
  for (let i = 0; i < titoli.length; i += 40) {
    const r = await chiedi(COMMONS, {
      action: 'query', titles: titoli.slice(i, i + 40).join('|'),
      prop: 'imageinfo|categories', iiprop: 'url|size|extmetadata', iiextmetadatafilter: 'Artist|LicenseShortName', iiurlwidth: '1600',
      clcategories: `${FEATURED}|${QUALITY}`, cllimit: 'max',
    })
    const normali = new Map((r.query?.normalized ?? []).map((n) => [n.to, n.from]))
    for (const p of Object.values(r.query?.pages ?? {})) if (p.imageinfo) pagine.set(normali.get(p.title) ?? p.title, p)
    await pausa(500)
  }
  return titoli.map((t) => pagine.get(t)).filter(Boolean)
}

/** File usati nelle voci di Wikipedia, con l'immagine principale di ogni voce in testa. */
async function fotoDelleVoci(voci) {
  const titoli = []
  const principali = new Set()
  for (const voce of voci) {
    const r = await chiedi(WIKIPEDIA, { action: 'query', titles: voce, redirects: '1', prop: 'pageimages|images', piprop: 'name', imlimit: 'max' })
    for (const p of Object.values(r.query?.pages ?? {})) {
      if (p.missing !== undefined) { console.warn(`  voce Wikipedia inesistente: "${voce}"`); continue }
      if (p.pageimage) { const t = `File:${p.pageimage.replace(/_/g, ' ')}`; principali.add(t); titoli.push(t) }
      for (const im of p.images ?? []) if (/\.(jpe?g|webp|tiff?)$/i.test(im.title)) titoli.push(im.title)
    }
    await pausa(500)
  }
  const unici = [...new Set(titoli)]
  const pagine = await infoCommons(unici)
  return pagine.map((p, index) => {
    const premi = (p.categories ?? []).map((c) => c.title)
    const priorita = premi.includes(FEATURED) ? 0 : premi.includes(QUALITY) ? 1 : principali.has(p.title) ? 2 : 3
    return { ...p, priorita, index }
  })
}

const [slug, ...titoli] = process.argv.slice(2)
if (!slug) {
  console.error('Uso: node scripts/contenuti/foto.mjs <slug> ["File:...jpg" ...]')
  process.exit(1)
}
const percorso = `src/contenuti/luoghi/${slug}.json`
const luogo = JSON.parse(readFileSync(percorso, 'utf8'))

const scelte = titoli.length
  ? (await infoCommons(titoli.map((t) => t.replace(/_/g, ' ')))).filter((p) => creditoDaImageinfo(p.imageinfo[0]))
  : scegliCandidati(await fotoDelleVoci(luogo.fotoWikipedia ?? [luogo.nome]), 3)
if (!scelte.length) {
  console.error(`${slug}: nessuna foto adatta trovata. Indica altre voci in fotoWikipedia o dei titoli "File:..." espliciti.`)
  process.exit(2)
}

const cartella = `public/foto/${slug}`
rmSync(cartella, { recursive: true, force: true })
mkdirSync(cartella, { recursive: true })
const foto = []
for (const [i, p] of scelte.entries()) {
  const info = p.imageinfo[0]
  const r = await fetch(info.thumburl ?? info.url, { headers: INTESTAZIONI })
  if (!r.ok) throw new Error(`download di ${p.title}: ${r.status}`)
  const originale = Buffer.from(await r.arrayBuffer())
  const n = i + 1
  await sharp(originale).rotate().resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 78 }).toFile(`${cartella}/${n}.webp`)
  await sharp(originale).rotate().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 72 }).toFile(`${cartella}/${n}-piccola.webp`)
  foto.push({ file: `foto/${slug}/${n}.webp`, ...creditoDaImageinfo(info) })
  console.log(`${slug} ${n}: ${p.title} — ${foto.at(-1).autore} · ${foto.at(-1).licenza}`)
  await pausa(500)
}

luogo.foto = foto
delete luogo.fotoWikipedia
writeFileSync(percorso, JSON.stringify(luogo, null, 2) + '\n')
