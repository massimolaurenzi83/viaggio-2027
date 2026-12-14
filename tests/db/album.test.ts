// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb } from './partecipanti'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db
const q = (sql: string, p: unknown[] = []) => t.db.query(sql, p)
const aggiungi = async (percorso: string, slug: string | null = null, byte = 300_000) =>
  (await t.righe<{ id: string }>("select public.aggiungi_foto($1, 'ny', 2, $2, '2027-08-16T15:00:00Z', $3) as id", [percorso, slug, byte]))[0].id

beforeEach(async () => { t = await creaDb(); await t.come('Aurora') }, 30000)

describe('album', () => {
  it('aggiungere una foto: visibile a tutti con autore, giorno e luogo; originale in attesa per l\'HP', async () => {
    await aggiungi('a/1.jpg', 'empire-state-building')
    await t.come('Biagio')
    expect(await t.righe("select p.nome, f.percorso, f.paese, f.giorno, f.slug, f.stato_hp from public.photos f join public.participants p on p.id = f.autore"))
      .toEqual([{ nome: 'Aurora', percorso: 'a/1.jpg', paese: 'ny', giorno: 2, slug: 'empire-state-building', stato_hp: 'attesa' }])
  })

  it('cuori: si alternano, non sulla propria foto', async () => {
    const id = await aggiungi('a/1.jpg')
    await expect(q('select public.cuore_foto($1)', [id])).rejects.toThrow(/tua foto/)
    await t.come('Biagio'); await q('select public.cuore_foto($1)', [id])
    await t.come('Ciccio'); await q('select public.cuore_foto($1)', [id])
    expect(await t.righe('select count(*)::int as n from public.photo_hearts')).toEqual([{ n: 2 }])
    await q('select public.cuore_foto($1)', [id])
    expect(await t.righe('select count(*)::int as n from public.photo_hearts')).toEqual([{ n: 1 }])
  })

  it('togliere: l\'autore sì, un altro no, l\'admin sì', async () => {
    const a = await aggiungi('a/1.jpg')
    const b = await aggiungi('a/2.jpg')
    await t.come('Biagio')
    await expect(q('select public.togli_foto($1)', [a])).rejects.toThrow(/solo chi/)
    await t.come('Aurora'); await q('select public.togli_foto($1)', [a])
    await t.come('Ciccio'); await q('select public.togli_foto($1)', [b])
    expect(await t.righe('select * from public.photos')).toEqual([])
  })

  it('originale arrivato sull\'HP: lo segna solo l\'autore', async () => {
    const id = await aggiungi('a/1.jpg')
    await t.come('Biagio')
    await expect(q('select public.segna_originale($1)', [id])).rejects.toThrow(/solo chi/)
    await t.come('Aurora'); await q('select public.segna_originale($1)', [id])
    expect(await t.righe('select stato_hp from public.photos')).toEqual([{ stato_hp: 'inviato' }])
  })

  it('servizio HP: originale atteso solo per l\'autore e finché non è arrivato', async () => {
    const id = await aggiungi('a/1.jpg')
    expect(await t.righe('select public.originale_atteso($1) as ok', [id])).toEqual([{ ok: true }])
    await t.come('Biagio')
    expect(await t.righe('select public.originale_atteso($1) as ok', [id])).toEqual([{ ok: false }])
    await t.come('sconosciuto')
    expect(await t.righe('select public.originale_atteso($1) as ok', [id])).toEqual([{ ok: false }])
    await t.come('Aurora'); await q('select public.segna_originale($1)', [id])
    expect(await t.righe('select public.originale_atteso($1) as ok', [id])).toEqual([{ ok: false }])
  })

  it('spazio usato: solo l\'admin, somma di album e sfide', async () => {
    await aggiungi('a/1.jpg', null, 300_000)
    await aggiungi('a/2.jpg', null, 200_000)
    await expect(q('select public.spazio_album()')).rejects.toThrow(/solo admin/)
    await t.come('Ciccio')
    expect(await t.righe('select public.spazio_album()::int as b')).toEqual([{ b: 500_000 }])
  })

  it('nessuna scrittura diretta; un dispositivo non collegato non vede', async () => {
    await aggiungi('a/1.jpg')
    await expect(q("insert into public.photos (autore, percorso, paese) select id, 'x', 'ny' from public.participants limit 1")).rejects.toThrow()
    await t.come('sconosciuto')
    expect(await t.righe('select * from public.photos')).toEqual([])
  })
})
