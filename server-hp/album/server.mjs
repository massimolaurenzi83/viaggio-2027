// Servizio sull'HP di Ciccio: riceve gli originali delle foto dell'album e li salva su disco.
// Nessuna dipendenza. Avvio: node server.mjs (variabili in server-hp/album/README.md).
import { createServer } from 'node:http'
import { createWriteStream, existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'

const ESTENSIONI = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp' }
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const MASSIMO = 60 * 1024 * 1024

/** verifica(token) → true se il token appartiene a un utente del progetto Supabase. */
export function creaServer({ cartella, verifica, origini }) {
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
    if (!token || !(await verifica(token).catch(() => false))) { res.writeHead(401).end(); req.resume(); return }
    if (Number(req.headers['content-length'] ?? 0) > MASSIMO) { res.writeHead(413).end(); req.resume(); return }
    const est = ESTENSIONI[(req.headers['content-type'] ?? '').split(';')[0]] ?? 'jpg'
    const finale = join(cartella, `${m[1]}.${est}`)
    if (existsSync(finale)) { res.writeHead(409).end(); req.resume(); return }
    const temporaneo = `${finale}.parziale`
    try {
      await pipeline(req, createWriteStream(temporaneo))
      renameSync(temporaneo, finale)
      res.writeHead(201).end()
    } catch {
      rmSync(temporaneo, { force: true })
      res.writeHead(500).end()
    }
  })
}

/** Token valido = Supabase risponde con un utente. Cache di 10 minuti per non chiedere a ogni foto. */
export function verificaSupabase(url, chiaveAnon) {
  const cache = new Map()
  return async (token) => {
    const c = cache.get(token)
    if (c && c > Date.now()) return true
    const r = await fetch(`${url}/auth/v1/user`, { headers: { Authorization: `Bearer ${token}`, apikey: chiaveAnon } })
    if (r.ok) cache.set(token, Date.now() + 600_000)
    return r.ok
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ORIGINI, CARTELLA, PORTA } = process.env
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !ORIGINI) { console.error('Mancano SUPABASE_URL, SUPABASE_ANON_KEY o ORIGINI'); process.exit(1) }
  const cartella = CARTELLA ?? join(process.env.HOME ?? '.', 'album-viaggio', 'originali')
  creaServer({ cartella, verifica: verificaSupabase(SUPABASE_URL, SUPABASE_ANON_KEY), origini: ORIGINI.split(',') })
    .listen(Number(PORTA ?? 8787), () => console.log(`Album: originali in ${cartella}, porta ${PORTA ?? 8787}`))
}
