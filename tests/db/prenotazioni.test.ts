// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb } from './partecipanti'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db

const VOLO = { compagnia: 'ITA Airways', codice: 'AZ610', da: 'FCO', a: 'JFK', partenza: '10:30', arrivo: '14:05', pnr: 'ABC12D' }
const salva = (id: string | null, titolo: string, dati: object, slug: string | null = null) =>
  t.righe<{ id: string }>('select public.salva_prenotazione($1, $2, $3, $4::jsonb, $5, $6, $7, null) as id',
    [id, slug ? 'biglietto' : 'volo', titolo, JSON.stringify(dati), '2027-08-15', 'America/New_York', slug]).then((r) => r[0].id)
const ultima = async () => (await t.righe<{ id: number; testo: string }>('select id, testo from public.activity order by id desc limit 1'))[0]
const prenotazioni = () => t.righe<{ titolo: string; dati: Record<string, string> }>('select titolo, dati from public.bookings order by titolo')

beforeEach(async () => { t = await creaDb(); await t.come('Biagio') }, 30000)

describe('prenotazioni', () => {
  it('aggiungere scrive nel registro, e si annulla', async () => {
    await salva(null, 'Volo AZ610 FCO → JFK', VOLO)
    expect((await prenotazioni()).map((p) => p.titolo)).toEqual(['Volo AZ610 FCO → JFK'])
    const a = await ultima()
    expect(a.testo).toBe('Biagio ha aggiunto Volo AZ610 FCO → JFK')
    await t.db.query('select public.annulla($1)', [a.id])
    expect(await prenotazioni()).toEqual([])
  })

  it('modificare e annullare la modifica riporta i dati di prima', async () => {
    const id = await salva(null, 'Volo AZ610 FCO → JFK', VOLO)
    await salva(id, 'Volo AZ611 FCO → JFK', { ...VOLO, codice: 'AZ611' })
    expect((await ultima()).testo).toBe('Biagio ha modificato Volo AZ611 FCO → JFK')
    await t.db.query('select public.annulla($1)', [(await ultima()).id])
    expect((await prenotazioni())[0].dati.codice).toBe('AZ610')
  })

  it('non si annulla una modifica superata da un\'altra', async () => {
    const id = await salva(null, 'Volo', VOLO)
    await salva(id, 'Volo 2', VOLO)
    const vecchia = await ultima()
    await salva(id, 'Volo 3', VOLO)
    await expect(t.db.query('select public.annulla($1)', [vecchia.id])).rejects.toThrow(/non più annullabile/)
  })

  it('togliere e annullare la rimozione', async () => {
    const id = await salva(null, 'Biglietto Empire State Building', { ora: '19:30' }, 'empire-state-building')
    await t.db.query('select public.togli_prenotazione($1)', [id])
    expect(await prenotazioni()).toEqual([])
    expect((await ultima()).testo).toBe('Biagio ha tolto Biglietto Empire State Building')
    await t.db.query('select public.annulla($1)', [(await ultima()).id])
    expect((await prenotazioni()).map((p) => p.titolo)).toEqual(['Biglietto Empire State Building'])
  })

  it('luogo inesistente rifiutato; nessuna scrittura diretta', async () => {
    await expect(salva(null, 'X', {}, 'non-esiste')).rejects.toThrow(/luogo inesistente/)
    await expect(t.db.query("insert into public.bookings (tipo, titolo, data) values ('volo', 'x', '2027-08-15')")).rejects.toThrow()
  })

  it('un dispositivo non collegato non vede né scrive', async () => {
    await salva(null, 'Volo', VOLO)
    await t.come('sconosciuto')
    expect(await t.righe('select * from public.bookings')).toEqual([])
    await expect(salva(null, 'Volo', VOLO)).rejects.toThrow(/non collegato/)
  })
})
