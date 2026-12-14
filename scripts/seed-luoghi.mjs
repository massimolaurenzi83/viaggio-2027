// Genera le righe SQL della tabella places dall'elenco dei luoghi (src/contenuti/elenco.ts).
// Uso: node scripts/seed-luoghi.mjs   → stampa il blocco da incollare nella migrazione tra "-- seed:inizio" e "-- seed:fine".
// Un test controlla che la migrazione contenga esattamente questo blocco.
import { ELENCO } from '../src/contenuti/elenco.ts'

export function sqlSeed() {
  const testo = (x) => `'${x.replaceAll("'", "''")}'`
  const righe = ELENCO.map((v, i) => `  (${testo(v.slug)}, ${testo(v.nome)}, '${v.paese}', '${v.categoria}', ${i + 1})`)
  return `insert into public.places (slug, nome, paese, categoria, ordine) values\n${righe.join(',\n')};`
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(sqlSeed())
