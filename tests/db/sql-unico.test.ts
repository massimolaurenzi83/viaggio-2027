// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { STUB_SUPABASE } from './partecipanti'

const FILE = 'supabase/da-applicare/fasi-2-9.sql'

describe('file SQL unico per Ciccio', () => {
  it('contiene tutte le migrazioni dalla Fase 2, aggiornate', () => {
    const sql = readFileSync(FILE, 'utf8')
    for (const f of readdirSync('supabase/migrations').filter((n) => n >= '20261215' && n < '20261221').sort())
      expect(sql, f).toContain(readFileSync(`supabase/migrations/${f}`, 'utf8').trimEnd())
  })

  it('si applica in un colpo solo su un database con la sola Fase 1, come quello online', async () => {
    const db = new PGlite({ extensions: { pgcrypto } })
    await db.exec(STUB_SUPABASE)
    await db.exec(readFileSync('supabase/migrations/20261214000001_accesso.sql', 'utf8'))
    await db.exec(readFileSync(FILE, 'utf8'))
    const r = await db.query<{ n: number }>('select count(*)::int as n from public.places')
    expect(r.rows[0].n).toBeGreaterThan(80)
  }, 60000)

  it('le modifiche successive hanno ciascuna il suo file e si applicano sopra le precedenti', async () => {
    const dopo = readdirSync('supabase/migrations').filter((n) => n >= '20261221').sort()
    const db = new PGlite({ extensions: { pgcrypto } })
    await db.exec(STUB_SUPABASE)
    await db.exec(readFileSync('supabase/migrations/20261214000001_accesso.sql', 'utf8'))
    await db.exec(readFileSync(FILE, 'utf8'))
    for (const f of dopo) {
      const sql = readFileSync('supabase/da-applicare/' + f.replace(/^\d+_/, ''), 'utf8')
      expect(sql, f).toContain(readFileSync(`supabase/migrations/${f}`, 'utf8').trimEnd())
      await db.exec(sql)
    }
  }, 60000)
})
