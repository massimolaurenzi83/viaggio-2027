// Genera le righe della tabella public.consigli: film e musica da src/contenuti/consigli.ts,
// i luoghi (con la loro curiosità) dalle schede in src/contenuti/luoghi.
// Uso: node scripts/consigli-sql.mjs → riscrive il blocco tra "-- dati:inizio" e "-- dati:fine" della migrazione.
// Un test controlla che la migrazione contenga esattamente questo blocco.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { CONSIGLI, notifica } from '../src/contenuti/consigli.ts'
import { ELENCO } from '../src/contenuti/elenco.ts'

export const MIGRAZIONE = 'supabase/migrations/20261221000001_consigli.sql'

/** Taglia a parola intera: le notifiche lunghe l'iPhone le tronca male. */
export function accorcia(testo, max = 150) {
  if (testo.length <= max) return testo
  const pezzo = testo.slice(0, max - 1)
  return pezzo.slice(0, pezzo.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…'
}

export function sqlConsigli() {
  const t = (x) => `'${String(x).replaceAll("'", "''")}'`
  const righe = CONSIGLI.map((c, i) => {
    const n = notifica(c)
    return `  (${t(c.id)}, '${c.genere}', '${c.pubblico}', ${i + 1}, ${t(n.titolo)}, ${t(n.testo)}, ${t('/consiglio/' + c.id)})`
  })
  const cartella = fileURLToPath(new URL('../src/contenuti/luoghi/', import.meta.url))
  const schede = new Map(readdirSync(cartella).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(cartella, f), 'utf8'))).map((l) => [l.slug, l]))
  ELENCO.filter((v) => v.categoria === 'luogo' && schede.has(v.slug)).forEach((v, i) => {
    const l = schede.get(v.slug)
    righe.push(`  (${t('luogo-' + v.slug)}, 'luogo', 'tutti', ${i + 1}, ${t('📍 Il luogo della settimana: ' + l.nome)}, ${t('Lo sapevi? ' + accorcia(l.curiosita))}, ${t('/luogo/' + v.slug)})`)
  })
  return `insert into public.consigli (id, genere, pubblico, ordine, titolo, testo, url) values\n${righe.join(',\n')};`
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  const sql = readFileSync(MIGRAZIONE, 'utf8')
  const a = sql.indexOf('-- dati:inizio\n'), b = sql.indexOf('-- dati:fine')
  writeFileSync(MIGRAZIONE, sql.slice(0, a + '-- dati:inizio\n'.length) + sqlConsigli() + '\n' + sql.slice(b))
  console.log('Consigli aggiornati in ' + MIGRAZIONE)
}
