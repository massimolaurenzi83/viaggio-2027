// @vitest-environment node
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb } from './partecipanti'
import { MIGRAZIONE, sqlConsigli } from '../../scripts/consigli-sql.mjs'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db
type Riga = { nome: string; titolo: string; testo: string; url: string; quando: string }
const consigli = () => t.righe<Riga>(
  `select p.nome, q.titolo, q.testo, q.url, to_char(q.quando at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI') as quando
   from public.push_queue q join public.participants p on p.id = q.partecipante where q.tipo = 'consiglio' order by q.quando, q.id`)
const q = (sql: string, p: unknown[] = []) => t.db.query(sql, p)
/** Vota tutti i luoghi attivi per quella persona (come se avesse finito il voto). */
const votaTutto = (nome: string, valore = 3) =>
  q('insert into public.votes (participant_id, slug, valore) select p.id, pl.slug, $2 from public.participants p, public.places pl where p.nome = $1 and pl.attivo on conflict do nothing', [nome, valore])

beforeEach(async () => {
  t = await creaDb()
  await t.come('Ciccio')
  await q("select public.imposta_viaggio('2027-08-15', 'medio', 'ny-mx')")
  await t.comeAmministratoreDb()
}, 30000)

describe('consigli del venerdì', () => {
  it('la migrazione contiene i consigli generati da src/contenuti', () => {
    expect(readFileSync(MIGRAZIONE, 'utf8')).toContain(sqlConsigli())
  })

  it('appena una persona finisce di votare riceve subito il primo consiglio: un film (per Aurora quello per ragazzi)', async () => {
    await q("insert into public.votes (participant_id, slug, valore) select id, 'moma', 5 from public.participants where nome = 'Ciccio'")
    expect(await consigli()).toEqual([])
    await votaTutto('Ciccio')
    await votaTutto('Aurora')
    const r = await consigli()
    expect(r.map((x) => [x.nome, x.url])).toEqual([['Ciccio', '/consiglio/film-adulti-01'], ['Aurora', '/consiglio/film-ragazzi-01']])
    expect(r[0]).toMatchObject({ titolo: '🎉 Hai votato tutto! Ecco il tuo primo consiglio', testo: 'Preparati al viaggio a New York e in Messico: guarda «Colazione da Tiffany».' })
  })

  it('il venerdì alle 18 italiane, solo a chi ha finito di votare, a turno: musica, luogo (il più votato), film', async () => {
    await votaTutto('Ciccio')
    await q("update public.votes set valore = 6 where slug = 'chichen-itza'")
    await q("select public.prepara_consigli('2026-12-17')") // giovedì: niente
    await q("select public.prepara_consigli('2026-12-18')")
    await q("select public.prepara_consigli('2026-12-18')") // una volta sola
    await q("select public.prepara_consigli('2026-12-25')")
    await q("select public.prepara_consigli('2027-01-01')")
    const r = await consigli()
    expect(r.map((x) => [x.nome, x.url, x.quando]).slice(1)).toEqual([
      ['Ciccio', '/consiglio/musica-01', '2026-12-18T17:00'],
      ['Ciccio', '/luogo/chichen-itza', '2026-12-25T17:00'],
      ['Ciccio', '/consiglio/film-adulti-02', '2027-01-01T17:00'],
    ])
    expect(r[1]).toMatchObject({ titolo: '🎵 Entra nelle note del tuo viaggio', testo: 'Questa settimana ascolta «Empire State of Mind» di Jay-Z e Alicia Keys.' })
    expect(r[2].titolo).toBe('📍 Il luogo della settimana: Chichén Itzá')
    expect(r[2].testo).toMatch(/^Lo sapevi\? /)
  })

  it('d\'estate le 18 italiane sono le 16 UTC', async () => {
    await votaTutto('Biagio')
    await q("select public.prepara_consigli('2027-06-04')")
    expect((await consigli()).at(-1)).toMatchObject({ nome: 'Biagio', quando: '2027-06-04T16:00' })
  })

  it('l\'ultimo venerdì prima della partenza arriva a tutti il saluto, poi più niente', async () => {
    await votaTutto('Ciccio')
    await q("select public.prepara_consigli('2027-08-13')")
    await q("select public.prepara_consigli('2027-08-20')")
    const saluti = (await consigli()).filter((x) => x.url === '/')
    expect(saluti).toHaveLength(5)
    expect(saluti[0]).toMatchObject({ titolo: '✈️ Si parte!', quando: '2027-08-13T16:00' })
  })

  it('chi ha spento "Consigli del venerdì" non li riceve', async () => {
    await q("update public.participants set preferenze = '{\"consigli\": false}' where nome = 'Vanessa'")
    await votaTutto('Vanessa')
    await q("select public.prepara_consigli('2026-12-18')")
    expect(await consigli()).toEqual([])
  })

  it('mio_consiglio: l\'ultimo arrivato a me, non quelli futuri né degli altri', async () => {
    await votaTutto('Ciccio')
    await votaTutto('Biagio')
    await t.come('Ciccio')
    expect((await t.righe<{ u: string }>('select public.mio_consiglio() as u'))[0].u).toBe('/consiglio/film-adulti-01')
    await t.come('Caterina')
    expect((await t.righe<{ u: string | null }>('select public.mio_consiglio() as u'))[0].u).toBeNull()
    await expect(q("select public.prepara_consigli('2026-12-18')")).rejects.toThrow()
  })
})
