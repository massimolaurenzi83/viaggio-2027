// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb, type Nome } from './partecipanti'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db
const q = (sql: string, p: unknown[] = []) => t.db.query(sql, p)
type Riga = { nome: string; titolo: string; testo: string; url: string; quando: string }
const avvisi = () => t.righe<Riga>(
  `select p.nome, q.titolo, q.testo, q.url, to_char(q.quando at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI') as quando
   from public.push_queue q join public.participants p on p.id = q.partecipante where q.tipo = 'partenza' order by q.quando, p.nome`)
const segna = async (nome: Nome, voce: string, fatta = true) => {
  await t.come(nome)
  await q('select public.segna_pronto($1, $2)', [voce, fatta])
  await t.comeAmministratoreDb()
}
type Stato = {
  mie_voci: string[]; gruppo: { voce: string; chi: string }[]; mie: { id: number; testo: string; fatta: boolean }[]
  persone: { id: string; nome: string; voci: number; mie: number; mie_fatte: number }[]
}
const stato = async (nome: Nome) => {
  await t.come(nome)
  const [r] = await t.righe<{ s: Stato }>('select public.pronti() as s')
  await t.comeAmministratoreDb()
  return r.s
}

beforeEach(async () => {
  t = await creaDb()
  await t.come('Ciccio')
  await q("select public.imposta_viaggio('2027-08-15', 'medio', 'ny-mx')")
  await t.comeAmministratoreDb()
}, 30000)

describe('pronti a partire: spunte', () => {
  it('le mie voci sono mie; quelle di gruppo valgono per tutti e chiunque le può togliere', async () => {
    await segna('Ciccio', 'passaporto')
    await segna('Ciccio', 'gruppo-assicurazione')
    const b = await stato('Biagio')
    expect(b.mie_voci).toEqual([])
    expect(b.gruppo).toEqual([{ voce: 'gruppo-assicurazione', chi: 'Ciccio' }])
    expect((await stato('Ciccio')).mie_voci).toEqual(['passaporto'])
    await segna('Biagio', 'gruppo-assicurazione', false)
    expect((await stato('Ciccio')).gruppo).toEqual([])
  })

  it('la valigia propria è privata: agli altri arrivano solo i conteggi', async () => {
    await t.come('Aurora')
    const [{ id }] = await t.righe<{ id: number }>("select public.aggiungi_mia('Caricabatterie') as id")
    await q("select public.aggiungi_mia('Felpa')")
    await q('select public.segna_mia($1, true)', [id])
    await q("select public.segna_pronto('costume', true)")
    await t.comeAmministratoreDb()
    const a = await stato('Aurora')
    expect(a.mie.map((m) => [m.testo, m.fatta])).toEqual([['Caricabatterie', true], ['Felpa', false]])
    const c = await stato('Ciccio')
    expect(c.mie).toEqual([])
    expect(JSON.stringify(c)).not.toContain('Felpa')
    expect(c.persone.find((p) => p.nome === 'Aurora')).toMatchObject({ voci: 1, mie: 2, mie_fatte: 1 })
    expect(c.persone).toHaveLength(5)
  })

  it('non si toccano le voci degli altri, e i testi vuoti o le voci strane sono rifiutati', async () => {
    await t.come('Aurora')
    const [{ id }] = await t.righe<{ id: number }>("select public.aggiungi_mia('Felpa') as id")
    await t.come('Biagio')
    await q('select public.segna_mia($1, true)', [id])
    await q('select public.togli_mia($1)', [id])
    await expect(q("select public.aggiungi_mia('   ')")).rejects.toThrow()
    await expect(q("select public.segna_pronto('X; drop', true)")).rejects.toThrow()
    await t.comeAmministratoreDb()
    expect((await stato('Aurora')).mie).toMatchObject([{ testo: 'Felpa', fatta: false }])
  })

  it('le tabelle non sono leggibili direttamente', async () => {
    await t.come('Ciccio')
    await expect(q('select * from public.pronti')).rejects.toThrow()
    await expect(q('select * from public.pronti_mie')).rejects.toThrow()
  })
})

describe('pronti a partire: promemoria', () => {
  it('31 gennaio alle 18 italiane: passaporto a chi non l\'ha spuntato, una volta sola', async () => {
    await segna('Caterina', 'passaporto')
    await q("select public.prepara_partenza('2027-01-30')")
    await q("select public.prepara_partenza('2027-01-31')")
    await q("select public.prepara_partenza('2027-01-31')")
    const r = await avvisi()
    expect(r.map((x) => x.nome)).toEqual(['Aurora', 'Biagio', 'Ciccio', 'Vanessa'])
    expect(r[0]).toMatchObject({ titolo: '🛂 Controlla il passaporto', url: '/pronti', quando: '2027-01-31T17:00' })
    expect(r[0].testo).toContain('20 febbraio 2028')
  })

  it('ESTA a marzo, Messico e assicurazione a giugno, valigia una settimana prima', async () => {
    await segna('Ciccio', 'esta')
    await segna('Biagio', 'gruppo-assicurazione')
    await q("select public.prepara_partenza('2027-03-15')")
    await q("select public.prepara_partenza('2027-06-15')")
    await q("select public.prepara_partenza('2027-08-08')")
    const r = await avvisi()
    const di = (titolo: string) => r.filter((x) => x.titolo === titolo).map((x) => x.nome)
    expect(di('🇺🇸 Avete fatto l\'ESTA?')).toEqual(['Aurora', 'Biagio', 'Caterina', 'Vanessa'])
    expect(di('🇲🇽 Pronti per il Messico?')).toHaveLength(5)
    expect(r.some((x) => x.titolo.toLowerCase().includes('assicurazione'))).toBe(false)
    expect(di('🧳 Fra una settimana si parte!')).toHaveLength(5)
    expect(r.find((x) => x.titolo === '🇲🇽 Pronti per il Messico?')!.quando).toBe('2027-06-15T16:00')
  })

  it('senza assicurazione spuntata a giugno arriva anche quel promemoria', async () => {
    await q("select public.prepara_partenza('2027-06-15')")
    expect((await avvisi()).filter((x) => x.titolo === '🏥 Assicurazione sanitaria')).toHaveLength(5)
  })

  it('chi ha spento "Promemoria per la partenza" non li riceve', async () => {
    await q("update public.participants set preferenze = '{\"partenza\": false}' where nome = 'Vanessa'")
    await q("select public.prepara_partenza('2027-01-31')")
    expect((await avvisi()).map((x) => x.nome)).not.toContain('Vanessa')
  })

  it('dal 31 gennaio ogni altra notifica ricorda il passaporto a chi non l\'ha spuntato', async () => {
    await segna('Biagio', 'passaporto')
    const accoda = (nome: string, quando: string, chiave: string) =>
      q(`select public._accoda(id, 'gruppo', 'Viaggio 2027', 'Novità', '/', $2::timestamptz, $3) from public.participants where nome = $1`, [nome, quando, chiave])
    await accoda('Ciccio', '2027-01-20 10:00+00', 'a')
    await accoda('Ciccio', '2027-02-05 10:00+00', 'b')
    await accoda('Biagio', '2027-02-05 10:00+00', 'c')
    const prima = await t.righe<{ testo: string }>("select testo from public.da_inviare('2027-01-20 10:05+00')")
    expect(prima.map((x) => x.testo)).toEqual(['Novità'])
    const dopo = await t.righe<{ testo: string; partecipante: string }>("select testo from public.da_inviare('2027-02-05 10:05+00') order by testo")
    expect(dopo.map((x) => x.testo)).toEqual(['Novità', 'Novità · 🛂 Ricorda: controlla il passaporto'])
  })
})
