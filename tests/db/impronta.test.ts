// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb } from './partecipanti'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db
const q = (sql: string, p: unknown[] = []) => t.db.query(sql, p)
const CICCIO = '00000000-0000-0000-0000-000000000001'
const NUOVO = '00000000-0000-0000-0000-0000000000aa' // telefono appena "pulito": nuovo utente anonimo, non collegato

beforeEach(async () => {
  t = await creaDb()
  await q('insert into auth.users (id) values ($1)', [NUOVO])
}, 30000)

describe('accesso con impronta (funzioni per il server)', () => {
  it('chi è collegato a quel dispositivo', async () => {
    expect(await t.righe('select id is not null as ok, nome from public.pk_chi($1)', [CICCIO])).toEqual([{ ok: true, nome: 'Ciccio' }])
    expect(await t.righe('select * from public.pk_chi($1)', [NUOVO])).toEqual([])
  })

  it('la sfida si usa una volta sola e scade dopo 5 minuti', async () => {
    await q("select public.pk_sfida($1, 'abc')", [NUOVO])
    expect(await t.righe('select public.pk_prendi_sfida($1) as s', [NUOVO])).toEqual([{ s: 'abc' }])
    expect(await t.righe('select public.pk_prendi_sfida($1) as s', [NUOVO])).toEqual([{ s: null }])
    await q("select public.pk_sfida($1, 'vecchia')", [NUOVO])
    await q("update public.passkey_sfide set scade = now() - interval '1 second'")
    expect(await t.righe('select public.pk_prendi_sfida($1) as s', [NUOVO])).toEqual([{ s: null }])
  })

  it('salva la credenziale e con quella collega il telefono nuovo alla stessa persona', async () => {
    const [{ id: ciccio }] = await t.righe<{ id: string }>('select id from public.pk_chi($1)', [CICCIO])
    await q("select public.pk_salva('cred-1', $1, 'chiave', 0, array['internal','hybrid'])", [ciccio])
    expect(await t.righe('select * from public.pk_credenziali($1)', [ciccio])).toEqual([{ id: 'cred-1', trasporti: ['internal', 'hybrid'] }])
    expect(await t.righe("select partecipante = $1 as mia, chiave, contatore::int as contatore from public.pk_trova('cred-1')", [ciccio]))
      .toEqual([{ mia: true, chiave: 'chiave', contatore: 0 }])
    expect(await t.righe("select nome from public.pk_accedi('cred-1', $1, 5)", [NUOVO])).toEqual([{ nome: 'Ciccio' }])
    expect(await t.righe('select nome from public.pk_chi($1)', [NUOVO])).toEqual([{ nome: 'Ciccio' }])
    expect(await t.righe("select contatore::int as contatore from public.pk_trova('cred-1')")).toEqual([{ contatore: 5 }])
  })

  it('le funzioni del server non le chiama l\'app, e le tabelle non si leggono', async () => {
    await t.come('Ciccio')
    await expect(q('select * from public.pk_chi($1)', [CICCIO])).rejects.toThrow()
    await expect(q("select * from public.pk_accedi('x', $1, 1)", [NUOVO])).rejects.toThrow()
    await expect(q('select * from public.passkeys')).rejects.toThrow()
    await expect(q('select * from public.passkey_sfide')).rejects.toThrow()
  })

  it('ho_impronta: l\'app sa se la persona ha già attivato l\'impronta', async () => {
    await t.come('Ciccio')
    expect(await t.righe('select public.ho_impronta() as si')).toEqual([{ si: false }])
    await t.comeAmministratoreDb()
    const [{ id }] = await t.righe<{ id: string }>('select id from public.pk_chi($1)', [CICCIO])
    await q("select public.pk_salva('cred-1', $1, 'chiave', 0, null)", [id])
    await t.come('Ciccio')
    expect(await t.righe('select public.ho_impronta() as si')).toEqual([{ si: true }])
  })
})
