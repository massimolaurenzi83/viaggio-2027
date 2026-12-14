// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb } from './partecipanti'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db

const TAPPE = [
  { slug: 'moma', giorno: 1, momento: 'mattina', ordine: 0, motivo: '3 su 5' },
  { slug: 'central-park', giorno: 1, momento: 'pomeriggio', ordine: 0, motivo: '4 su 5' },
  { slug: 'broadway', giorno: 1, momento: 'sera', ordine: 0, motivo: 'Jolly di Aurora' },
  { slug: 'coney-island', giorno: 2, momento: 'mattina', ordine: 0, motivo: '2 su 5' },
]

async function ultima() {
  const [a] = await t.righe<{ id: number; tipo: string; testo: string; annullata: boolean }>('select id, tipo, testo, annullata from public.activity order by id desc limit 1')
  return a
}
const idDi = async (slug: string) => (await t.righe<{ id: string }>('select id from public.itinerary_items where slug = $1', [slug]))[0]?.id
const tappa = async (slug: string) =>
  (await t.righe<{ giorno: number; momento: string; ordine: number }>('select giorno, momento, ordine from public.itinerary_items where slug = $1', [slug]))[0]

beforeEach(async () => {
  t = await creaDb()
  await t.come('Ciccio')
  await t.db.query('select public.salva_itinerario($1, $2::jsonb, $3::jsonb)', ['ny', JSON.stringify(TAPPE), '{"moma": 12}'])
}, 30000)

describe('itinerario', () => {
  it('salva le tappe, ricorda i voti del momento e lo scrive nel registro', async () => {
    expect((await t.righe('select slug from public.itinerary_items')).length).toBe(4)
    const [s] = await t.righe<{ generato: { ny: { voti: unknown } } }>('select generato from public.itinerary_settings')
    expect(s.generato.ny.voti).toEqual({ moma: 12 })
    expect(await ultima()).toMatchObject({ tipo: 'genera', testo: "Ciccio ha generato l'itinerario di New York" })
  })

  it('spostare una tappa scrive un testo in chiaro (il 15/08/2027 è domenica)', async () => {
    await t.come('Vanessa')
    await t.db.query("select public.sposta_tappa($1, 2, 'sera', 0)", [await idDi('coney-island')])
    expect(await tappa('coney-island')).toEqual({ giorno: 2, momento: 'sera', ordine: 0 })
    expect((await ultima()).testo).toBe('Vanessa ha spostato Coney Island a lunedì sera')
  })

  it('annulla riporta la tappa dov\'era e segna l\'attività come annullata', async () => {
    await t.db.query("select public.sposta_tappa($1, 2, 'sera', 0)", [await idDi('moma')])
    const a = await ultima()
    await t.come('Biagio')
    await t.db.query('select public.annulla($1)', [a.id])
    expect(await tappa('moma')).toEqual({ giorno: 1, momento: 'mattina', ordine: 0 })
    const [segnata] = await t.righe<{ annullata: boolean }>('select annullata from public.activity where id = $1', [a.id])
    expect(segnata.annullata).toBe(true)
    expect((await ultima()).testo).toMatch(/^Biagio ha annullato: Ciccio ha spostato MoMA/)
  })

  it('annullare la data di partenza non cancella il ritmo scelto dopo da un altro', async () => {
    await t.db.query("select public.imposta_viaggio('2027-08-16', 'medio', 'ny-mx')")
    const vecchia = await ultima()
    await t.come('Biagio')
    await t.db.query("select public.imposta_viaggio('2027-08-16', 'rilassato', 'ny-mx')")
    await t.come('Ciccio')
    await expect(t.db.query('select public.annulla($1)', [vecchia.id])).rejects.toThrow(/non più annullabile/)
    expect(await t.righe('select ritmo from public.itinerary_settings')).toEqual([{ ritmo: 'rilassato' }])
  })

  it('annullare un\'aggiunta già spostata da un altro non cancella la tappa', async () => {
    const id = (await t.righe<{ id: string }>("select public.aggiungi_tappa('ny', 'empire-state-building', 2, 'mattina') as id"))[0].id
    const vecchia = await ultima()
    await t.db.query("select public.sposta_tappa($1, 3, 'sera', 0)", [id])
    await expect(t.db.query('select public.annulla($1)', [vecchia.id])).rejects.toThrow(/non più annullabile/)
    expect(await tappa('empire-state-building')).toMatchObject({ giorno: 3, momento: 'sera' })
  })

  it('non si annulla una modifica superata da un\'altra', async () => {
    const id = await idDi('moma')
    await t.db.query("select public.sposta_tappa($1, 2, 'sera', 0)", [id])
    const vecchia = await ultima()
    await t.db.query("select public.sposta_tappa($1, 1, 'sera', 1)", [id])
    await expect(t.db.query('select public.annulla($1)', [vecchia.id])).rejects.toThrow(/non più annullabile/)
  })

  it('togli e aggiungi si annullano', async () => {
    await t.db.query('select public.togli_tappa($1)', [await idDi('broadway')])
    expect(await tappa('broadway')).toBeUndefined()
    await t.db.query('select public.annulla($1)', [(await ultima()).id])
    expect(await tappa('broadway')).toEqual({ giorno: 1, momento: 'sera', ordine: 0 })

    await t.db.query("select public.aggiungi_tappa('ny', 'pizza', 2, 'pomeriggio')")
    expect(await tappa('pizza')).toEqual({ giorno: 2, momento: 'pomeriggio', ordine: 0 })
    await t.db.query('select public.annulla($1)', [(await ultima()).id])
    expect(await tappa('pizza')).toBeUndefined()
  })

  it('un luogo compare una volta sola', async () => {
    await expect(t.db.query("select public.aggiungi_tappa('ny', 'moma', 2, 'sera')")).rejects.toThrow(/già nell'itinerario/)
  })

  it('riordina e annulla il riordino', async () => {
    await t.db.query("select public.aggiungi_tappa('ny', 'pizza', 1, 'mattina')")
    const moma = await idDi('moma')
    const pizza = await idDi('pizza')
    await t.db.query("select public.riordina('ny', 1, 'mattina', $1::uuid[])", [[pizza, moma]])
    expect((await tappa('pizza')).ordine).toBe(0)
    await t.db.query('select public.annulla($1)', [(await ultima()).id])
    expect((await tappa('moma')).ordine).toBe(0)
  })

  it('rigenerare si può annullare finché nessuno ha toccato le tappe', async () => {
    await t.db.query('select public.salva_itinerario($1, $2::jsonb, $3::jsonb)', ['ny', JSON.stringify(TAPPE.slice(0, 1)), '{}'])
    expect((await t.righe('select slug from public.itinerary_items')).length).toBe(1)
    await t.db.query('select public.annulla($1)', [(await ultima()).id])
    expect((await t.righe('select slug from public.itinerary_items')).length).toBe(4)
  })

  it('impostazioni del viaggio: cambiano i giorni della settimana nei testi', async () => {
    await t.db.query("select public.imposta_viaggio('2027-08-16', 'intenso', 'ny-mx')")
    expect((await ultima()).testo).toBe('Ciccio ha impostato la partenza al 16/08/2027, ritmo intenso')
    await t.db.query("select public.sposta_tappa($1, 1, 'sera', 1)", [await idDi('moma')])
    expect((await ultima()).testo).toBe('Ciccio ha spostato MoMA a lunedì sera')
  })

  it('il Messico parte dopo i 4 giorni di New York', async () => {
    await t.db.query('select public.salva_itinerario($1, $2::jsonb, $3::jsonb)', ['mx', JSON.stringify([{ slug: 'holbox', giorno: 1, momento: 'mattina', ordine: 0, motivo: '' }]), '{}'])
    await t.db.query("select public.sposta_tappa($1, 1, 'sera', 0)", [await idDi('holbox')])
    expect((await ultima()).testo).toBe('Ciccio ha spostato Holbox a giovedì sera')
  })

  it('nessuno scrive direttamente nelle tabelle e le funzioni interne non si chiamano', async () => {
    await expect(t.db.query("update public.itinerary_items set giorno = 3")).rejects.toThrow()
    await expect(t.db.query("insert into public.activity (tipo, testo) values ('x', 'y')")).rejects.toThrow()
    await expect(t.db.query("select public._metti_tappe('ny', '[]'::jsonb)")).rejects.toThrow()
  })
})
