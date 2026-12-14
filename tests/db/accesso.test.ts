// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { creaDb, nuovoUtente, comeUtente, impostaCodice } from './helpers'

type Riga = { id: string; nome: string; colore: string; is_admin: boolean }

describe('accesso con codice personale', () => {
  let db: PGlite
  beforeEach(async () => {
    db = await creaDb()
    await impostaCodice(db, 'Ciccio', 'K7M2QX9P')
  })

  it('redeem_invite con codice giusto collega il dispositivo e restituisce Ciccio', async () => {
    const uid = await nuovoUtente(db)
    const r = await comeUtente<Riga>(db, uid, 'select * from redeem_invite($1)', ['k7m2-qx9p'])
    expect(r.rows).toHaveLength(1)
    expect(r.rows[0].nome).toBe('Ciccio')
    expect(r.rows[0].is_admin).toBe(true)
  })

  it('redeem_invite con codice sbagliato restituisce zero righe e registra il tentativo', async () => {
    const uid = await nuovoUtente(db)
    const r = await comeUtente(db, uid, 'select * from redeem_invite($1)', ['AAAABBBB'])
    expect(r.rows).toHaveLength(0)
    const t = await db.query<{ n: number }>('select count(*)::int as n from invite_attempts where user_id = $1 and ok = false', [uid])
    expect(t.rows[0].n).toBe(1)
  })

  it('redeem_invite collega più dispositivi allo stesso partecipante', async () => {
    const a = await nuovoUtente(db)
    const b = await nuovoUtente(db)
    await comeUtente(db, a, 'select * from redeem_invite($1)', ['K7M2QX9P'])
    await comeUtente(db, b, 'select * from redeem_invite($1)', ['K7M2QX9P'])
    for (const uid of [a, b]) {
      const r = await comeUtente<Riga>(db, uid, 'select * from chi_sono()')
      expect(r.rows[0].nome).toBe('Ciccio')
    }
  })

  it('redeem_invite blocca dopo 10 tentativi falliti in un\'ora', async () => {
    const uid = await nuovoUtente(db)
    for (let i = 0; i < 10; i++) await comeUtente(db, uid, 'select * from redeem_invite($1)', ['AAAABBBB'])
    await expect(comeUtente(db, uid, 'select * from redeem_invite($1)', ['K7M2QX9P'])).rejects.toThrow(/troppi tentativi/)
  })

  it('redeem_invite senza sessione lancia non autenticato', async () => {
    await expect(comeUtente(db, null, 'select * from redeem_invite($1)', ['K7M2QX9P'])).rejects.toThrow(/non autenticato/)
  })

  it('participants non è leggibile da un dispositivo non collegato', async () => {
    const uid = await nuovoUtente(db)
    const r = await comeUtente(db, uid, 'select id, nome from participants')
    expect(r.rows).toHaveLength(0)
  })

  it('participants è leggibile da un dispositivo collegato, ma non invite_hash', async () => {
    const uid = await nuovoUtente(db)
    await comeUtente(db, uid, 'select * from redeem_invite($1)', ['K7M2QX9P'])
    const r = await comeUtente(db, uid, 'select id, nome, colore, is_admin from participants')
    expect(r.rows).toHaveLength(5)
    await expect(comeUtente(db, uid, 'select invite_hash from participants')).rejects.toThrow(/permission denied/)
  })

  it('revoca_dispositivi scollega i dispositivi', async () => {
    const uid = await nuovoUtente(db)
    const r = await comeUtente<Riga>(db, uid, 'select * from redeem_invite($1)', ['K7M2QX9P'])
    await db.query('select revoca_dispositivi($1)', [r.rows[0].id])
    const dopo = await comeUtente(db, uid, 'select * from chi_sono()')
    expect(dopo.rows).toHaveLength(0)
  })

  it('ping risponde ok', async () => {
    const r = await db.query<{ ping: string }>('select ping()')
    expect(r.rows[0].ping).toBe('ok')
  })
})
