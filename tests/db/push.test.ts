// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb } from './partecipanti'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db
type Riga = { nome: string; tipo: string; titolo: string; testo: string; url: string; quando: string }
const coda = (tipo?: string) => t.righe<Riga>(
  `select p.nome, q.tipo, q.titolo, q.testo, q.url, to_char(q.quando at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI') as quando
   from public.push_queue q join public.participants p on p.id = q.partecipante
   ${tipo ? 'where q.tipo = $1' : ''} order by q.quando, p.nome`, tipo ? [tipo] : [])
const q = (sql: string, p: unknown[] = []) => t.db.query(sql, p)

beforeEach(async () => {
  t = await creaDb()
  await t.come('Ciccio')
  await q("select public.imposta_viaggio('2027-08-15', 'medio', 'ny-mx')")
}, 30000)

describe('iscrizioni', () => {
  it('iscrizione, reiscrizione dallo stesso telefono, cancellazione; nessuno le legge', async () => {
    await q("select public.iscrivi_push('https://push/1', 'k1', 'a1')")
    await t.come('Aurora')
    await q("select public.iscrivi_push('https://push/1', 'k2', 'a2')")
    await t.comeAmministratoreDb()
    expect(await t.righe("select p.nome, s.p256dh from public.push_subscriptions s join public.participants p on p.id = s.partecipante"))
      .toEqual([{ nome: 'Aurora', p256dh: 'k2' }])
    await t.come('Aurora')
    await expect(q('select * from public.push_subscriptions')).rejects.toThrow()
    await q("select public.disiscrivi_push('https://push/1')")
    await t.comeAmministratoreDb()
    expect(await t.righe('select * from public.push_subscriptions')).toEqual([])
  })
})

describe('notifiche dal registro', () => {
  it('una modifica avvisa gli altri 4, non chi l\'ha fatta; chi ha spento le notifiche no', async () => {
    await t.comeAmministratoreDb()
    await q("update public.participants set preferenze = '{\"notifiche\": false}' where nome = 'Vanessa'")
    await q('delete from public.push_queue')
    await t.come('Biagio')
    await q("select public.check_in('empire-state-building', true)")
    await t.comeAmministratoreDb()
    const righe = await coda('gruppo')
    expect(righe.map((r) => r.nome).sort()).toEqual(['Aurora', 'Caterina', 'Ciccio'])
    expect(righe[0]).toMatchObject({ titolo: 'Viaggio 2027', testo: 'Biagio ha timbrato il passaporto: Empire State Building', url: '/attivita' })
  })
})

describe('notifiche programmate', () => {
  it('promemoria della prenotazione: la sera prima alle 20 ora locale, una volta sola', async () => {
    await t.come('Biagio')
    await q("select public.salva_prenotazione(null, 'biglietto', 'Biglietto Empire State Building', '{\"ora\": \"19:30\"}', '2027-08-16', 'America/New_York', null, null)")
    await t.comeAmministratoreDb()
    await q("delete from public.push_queue")
    await q("select public.prepara_notifiche('2027-08-15')")
    await q("select public.prepara_notifiche('2027-08-15')")
    const r = await coda('promemoria')
    expect(r).toHaveLength(5)
    expect(r[0]).toMatchObject({ quando: '2027-08-16T00:00', titolo: 'Domani: Biglietto Empire State Building', url: '/prenotazioni' })
  })

  it('cambio di fuso: arrivo a New York, arrivo in Messico, rientro in Italia', async () => {
    await t.comeAmministratoreDb()
    for (const d of ['2027-08-15', '2027-08-19', '2027-08-29']) await q('select public.prepara_notifiche($1)', [d])
    const r = await coda('fuso')
    const perData = [...new Map(r.map((x) => [x.quando, x.testo])).entries()]
    expect(perData).toEqual([
      ['2027-08-15T12:00', 'Benvenuti a New York: orologi indietro di 6 ore rispetto all\'Italia.'],
      ['2027-08-19T13:00', 'Benvenuti in Messico: a Cancún gli orologi vanno indietro di un\'altra ora (7 ore meno dell\'Italia).'],
      ['2027-08-29T06:00', 'Bentornati! Rimettete gli orologi all\'ora italiana.'],
    ])
    expect(r).toHaveLength(15)
  })

  it('parole a sorpresa: 2–4 al giorno tra le 9 e le 21 ora locale, solo nei giorni di viaggio e a chi le vuole', async () => {
    await t.comeAmministratoreDb()
    await q("update public.participants set preferenze = '{\"parole\": false}' where nome = 'Ciccio'")
    await q("select public.prepara_notifiche('2027-08-20')")
    await q("select public.prepara_notifiche('2027-03-01')")
    const r = await t.righe<{ nome: string; n: number; ore: number[] }>(
      `select p.nome, count(*)::int as n, array_agg(extract(hour from q.quando at time zone 'America/Cancun')::int) as ore
       from public.push_queue q join public.participants p on p.id = q.partecipante where q.tipo = 'parola' group by p.nome order by p.nome`)
    expect(r.map((x) => x.nome)).toEqual(['Aurora', 'Biagio', 'Caterina', 'Vanessa'])
    for (const x of r) {
      expect(x.n).toBeGreaterThanOrEqual(2); expect(x.n).toBeLessThanOrEqual(4)
      for (const o of x.ore) { expect(o).toBeGreaterThanOrEqual(9); expect(o).toBeLessThan(21) }
    }
  })

  it('promemoria del voto: la domenica prima del viaggio, a chi non ha finito', async () => {
    await t.comeAmministratoreDb()
    await q("select public.prepara_notifiche('2027-03-07')")
    await q("select public.prepara_notifiche('2027-03-08')")
    const r = await coda('voto')
    expect(r).toHaveLength(5)
    expect(r[0]).toMatchObject({ quando: '2027-03-07T18:00', url: '/' })
    expect(r[0].testo).toMatch(/^Ti mancano \d+ luoghi da votare/)
  })
})

describe('invio (funzione del server)', () => {
  it('promemoria del volo di andata: alle 20 dove si è la sera prima (Roma), con l\'ora di partenza', async () => {
    await t.come('Biagio')
    await q(`select public.salva_prenotazione(null, 'volo', 'Volo AZ610', '{"partenza": "10:30", "da": "FCO", "a": "JFK"}', '2027-08-15', 'America/New_York', null, null)`)
    await t.comeAmministratoreDb()
    await q("delete from public.push_queue")
    await q("select public.prepara_notifiche('2027-08-14')")
    const r = await coda('promemoria')
    expect(r).toHaveLength(5)
    expect(r[0]).toMatchObject({ quando: '2027-08-14T18:00', testo: 'Ore 10:30 · apri la prenotazione' })
  })

  it('prenotazione cambiata o tolta: niente promemoria vecchi o doppi', async () => {
    await t.come('Biagio')
    const id = (await t.righe<{ id: string }>(`select public.salva_prenotazione(null, 'biglietto', 'Empire', '{"ora": "19:30"}', '2027-08-16', 'America/New_York', null, null) as id`))[0].id
    await t.comeAmministratoreDb()
    await q("delete from public.push_queue")
    await q("select public.prepara_notifiche('2027-08-15')")
    await t.come('Biagio')
    await q(`select public.salva_prenotazione($1, 'biglietto', 'Empire', '{"ora": "21:00"}', '2027-08-16', 'America/New_York', null, null)`, [id])
    await t.comeAmministratoreDb()
    await q("select public.prepara_notifiche('2027-08-15')")
    const r = await coda('promemoria')
    expect(r).toHaveLength(5)
    expect(r.every((x) => x.testo.startsWith('Ore 21:00'))).toBe(true)
    await t.come('Biagio')
    await q(`select public.salva_prenotazione($1, 'biglietto', 'Empire', '{"ora": "21:00"}', '2027-08-20', 'America/New_York', null, null)`, [id])
    await t.comeAmministratoreDb()
    expect(await coda('promemoria')).toEqual([])
  })

  it('chi spegne un tipo di notifica non riceve nemmeno quelle già in coda', async () => {
    await t.comeAmministratoreDb()
    await q(`insert into public.push_queue (partecipante, tipo, titolo, testo, url, quando, chiave)
             select id, 'parola', 'p', 't', '/parole', '2027-08-20T15:00Z', 'x-' || nome from public.participants where nome in ('Aurora', 'Biagio')`)
    await q(`update public.participants set preferenze = '{"parole": false}' where nome = 'Aurora'`)
    const r = await t.righe<{ nome: string }>("select p.nome from public.da_inviare('2027-08-20T16:00Z') d join public.participants p on p.id = d.partecipante")
    expect(r).toEqual([{ nome: 'Biagio' }])
  })

  it('due invii sovrapposti non mandano due volte; se l\'invio non va a buon fine si riprova più tardi', async () => {
    await t.comeAmministratoreDb()
    await q(`insert into public.push_queue (partecipante, tipo, titolo, testo, url, quando, chiave)
             select id, 'gruppo', 'g', 't', '/', '2027-08-20T15:00Z', 'z' from public.participants where nome = 'Aurora'`)
    expect(await t.righe("select id from public.da_inviare('2027-08-20T16:00Z')")).toHaveLength(1)
    expect(await t.righe("select id from public.da_inviare('2027-08-20T16:01Z')")).toHaveLength(0)
    // Nessuna conferma di invio: dopo 10 minuti torna disponibile.
    expect(await t.righe("select id from public.da_inviare('2027-08-20T16:12Z')")).toHaveLength(1)
  })

  it('da_inviare: solo quelle scadute; le parole aspettano se uno sta ascoltando un\'audioguida', async () => {
    await t.comeAmministratoreDb()
    await q(`insert into public.push_queue (partecipante, tipo, titolo, testo, url, quando, chiave)
             select id, 'parola', 'p', 't', '/parole', '2027-08-20T15:00Z', 'x-' || nome from public.participants where nome in ('Aurora', 'Biagio')`)
    await q(`insert into public.push_queue (partecipante, tipo, titolo, testo, url, quando, chiave)
             select id, 'gruppo', 'g', 't', '/', '2027-08-20T18:00Z', 'y' from public.participants where nome = 'Aurora'`)
    await t.come('Aurora')
    await q("select public.in_ascolto(10)")
    await expect(q("select * from public.da_inviare('2027-08-20T16:00Z')")).rejects.toThrow()
    await t.comeAmministratoreDb()
    await q("update public.push_stato set ascolto_fino = '2027-08-20T16:05Z'")
    const r = await t.righe<{ nome: string; tipo: string }>(
      "select p.nome, d.tipo from public.da_inviare('2027-08-20T16:00Z') d join public.participants p on p.id = d.partecipante order by p.nome")
    expect(r).toEqual([{ nome: 'Biagio', tipo: 'parola' }])
  })
})
