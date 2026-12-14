// Servizio sull'HP di Ciccio: riceve gli originali delle foto dell'album e li salva su disco.
// Nessuna dipendenza. Avvio: node server.mjs (variabili in server-hp/album/README.md).
import { createServer } from 'node:http'
import { createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { statfs } from 'node:fs/promises'
import { Transform } from 'node:stream'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'

const ESTENSIONI = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp' }
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const MASSIMO = 60 * 1024 * 1024
/** Sotto questo spazio libero (byte) non si scrive più: l'HP serve anche per altro. */
const MINIMO_LIBERO = 5 * 1024 * 1024 * 1024
const liberoSuDisco = async (cartella) => { const s = await statfs(cartella); return s.bavail * s.bsize }

/** verifica(token, id) → true se chi chiama è un partecipante e la foto id è sua e in attesa dell'originale. */
export function creaServer({ cartella, verifica, origini, massimo = MASSIMO, spazioLibero = liberoSuDisco }) {
  mkdirSync(cartella, { recursive: true })
  return createServer(async (req, res) => {
    const origine = req.headers.origin
    if (origine && origini.includes(origine)) {
      res.setHeader('Access-Control-Allow-Origin', origine)
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
      res.setHeader('Vary', 'Origin')
    }
    if (req.method === 'OPTIONS') { res.writeHead(204).end(); return }
    const m = /^\/originali\/([^/?]+)$/.exec(req.url ?? '')
    if (req.method !== 'POST' || !m || !ID.test(m[1])) { res.writeHead(404).end(); req.resume(); return }
    const token = (req.headers.authorization ?? '').replace(/^Bearer /, '')
    if (!token) { res.writeHead(401).end(); req.resume(); return }
    if (!(await verifica(token, m[1]).catch(() => false))) { res.writeHead(403).end(); req.resume(); return }
    if (Number(req.headers['content-length'] ?? 0) > massimo) { res.writeHead(413).end(); req.resume(); return }
    if ((await spazioLibero(cartella).catch(() => 0)) < MINIMO_LIBERO) { res.writeHead(507).end(); req.resume(); return }
    const est = ESTENSIONI[(req.headers['content-type'] ?? '').split(';')[0]] ?? 'jpg'
    const finale = join(cartella, `${m[1]}.${est}`)
    if (existsSync(finale)) { res.writeHead(409).end(); req.resume(); return }
    const temporaneo = `${finale}.parziale`
    try {
      // Il limite si conta mentre arrivano i byte: l'intestazione content-length può mancare (invio a pezzi).
      let ricevuti = 0
      const limite = new Transform({ transform(pezzo, _c, avanti) {
        ricevuti += pezzo.length
        avanti(ricevuti > massimo ? Object.assign(new Error('troppo grande'), { troppo: true }) : null, pezzo)
      } })
      await pipeline(req, limite, createWriteStream(temporaneo))
      renameSync(temporaneo, finale)
      res.writeHead(201).end()
    } catch (e) {
      rmSync(temporaneo, { force: true })
      if (!res.headersSent) res.writeHead(e && e.troppo ? 413 : 500, { Connection: 'close' }).end()
    }
  })
}

/**
 * Chiede a Supabase, con il token di chi carica, se la foto è sua e aspetta l'originale (funzione originale_atteso).
 * Un utente anonimo non collegato a un partecipante riceve false. Cache breve e limitata.
 */
export function verificaSupabase(url, chiaveAnon) {
  const cache = new Map()
  return async (token, id) => {
    const k = `${token}|${id}`
    const c = cache.get(k)
    if (c && c > Date.now()) return true
    const r = await fetch(`${url}/rest/v1/rpc/originale_atteso`, {
      method: 'POST', body: JSON.stringify({ p_id: id }),
      headers: { Authorization: `Bearer ${token}`, apikey: chiaveAnon, 'Content-Type': 'application/json' },
    })
    const ok = r.ok && (await r.json()) === true
    if (ok) {
      if (cache.size > 500) cache.clear()
      cache.set(k, Date.now() + 600_000)
    }
    return ok
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ORIGINI, CARTELLA, PORTA } = process.env
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ORIGINI) { console.error('Mancano SUPABASE_URL, SUPABASE_ANON_KEY o ORIGINI'); process.exit(1) }
  const cartella = CARTELLA ?? join(process.env.HOME ?? '.', 'album-viaggio', 'originali')
  creaServer({ cartella, verifica: verificaSupabase(SUPABASE_URL, SUPABASE_ANON_KEY), origini: ORIGINI.split(',') })
    .listen(Number(PORTA ?? 8787), () => console.log(`Album: originali in ${cartella}, porta ${PORTA ?? 8787}`))
}
