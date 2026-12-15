// Postgres in memoria (PGlite) con le migrazioni del progetto, per provare tabelle, regole e funzioni del database.
// Imita Supabase: schema auth con auth.uid(), ruoli anon/authenticated/service_role e i loro privilegi predefiniti
// (così un "revoke" dimenticato in una migrazione fa fallire i test).
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

export const STUB_SUPABASE = `
  create schema extensions;
  create schema auth;
  create role anon; create role authenticated; create role service_role;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, extensions, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`

export const NOMI = ['Ciccio', 'Caterina', 'Biagio', 'Vanessa', 'Aurora'] as const
export type Nome = (typeof NOMI)[number]
const uid = (i: number) => `00000000-0000-0000-0000-00000000000${i + 1}`

export async function creaDb() {
  const db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(STUB_SUPABASE)
  const cartella = join(process.cwd(), 'supabase/migrations')
  for (const f of readdirSync(cartella).filter((n) => n.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(cartella, f), 'utf8'))
  }
  for (const [i, nome] of NOMI.entries()) {
    await db.query('insert into auth.users (id) values ($1)', [uid(i)])
    await db.query(
      'insert into public.participant_devices (user_id, participant_id) select $1, id from public.participants where nome = $2',
      [uid(i), nome],
    )
  }

  /** Da qui in poi le query sono fatte da quel partecipante, con il ruolo "authenticated". */
  async function come(nome: Nome | 'sconosciuto') {
    const id = nome === 'sconosciuto' ? '00000000-0000-0000-0000-0000000000ff' : uid(NOMI.indexOf(nome))
    await db.exec(`reset role; select set_config('test.uid', '${id}', false); set role authenticated;`)
  }
  /** Torna superutente (per preparare i dati). */
  async function comeAmministratoreDb() {
    await db.exec(`reset role; select set_config('test.uid', '', false);`)
  }
  async function righe<T>(sql: string, parametri: unknown[] = []) {
    return (await db.query<T>(sql, parametri)).rows
  }
  return { db, come, comeAmministratoreDb, righe }
}
