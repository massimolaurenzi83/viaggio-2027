import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync } from 'node:fs'
import { createHash, randomUUID } from 'node:crypto'

const MIGRAZIONI = ['supabase/migrations/20261214000001_accesso.sql']

/** Database in memoria con lo stub di Supabase e tutte le migrazioni applicate. */
export async function creaDb(): Promise<PGlite> {
  const db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(readFileSync('tests/db/auth-stub.sql', 'utf8'))
  for (const m of MIGRAZIONI) await db.exec(readFileSync(m, 'utf8'))
  return db
}

/** Crea un utente (dispositivo con sessione anonima) e ne restituisce l'id. */
export async function nuovoUtente(db: PGlite): Promise<string> {
  const id = randomUUID()
  await db.query('insert into auth.users (id) values ($1)', [id])
  return id
}

/** Esegue una query come ruolo `authenticated` con auth.uid() = uid (null = nessuna sessione). */
export async function comeUtente<T = Record<string, unknown>>(
  db: PGlite, uid: string | null, sql: string, params: unknown[] = [],
) {
  return db.transaction(async (tx) => {
    await tx.exec('set local role authenticated')
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? ''])
    return tx.query<T>(sql, params)
  })
}

/** Imposta l'hash sha256 (esadecimale) del codice d'invito per un partecipante. */
export async function impostaCodice(db: PGlite, nome: string, codice: string) {
  const hash = createHash('sha256').update(codice).digest('hex')
  await db.query('update participants set invite_hash = $1 where nome = $2', [hash, nome])
}
