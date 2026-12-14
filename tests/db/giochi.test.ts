// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { creaDb, type Nome } from './partecipanti'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db

type Punti = { nome: string; timbri: number; quiz: number; sfide: number; parole: number; bingo: number; totale: number; prima_linea: string | null }
const punti = async (nome: Nome) => (await t.righe<Punti>('select * from public.punteggi()')).find((r) => r.nome === nome)!
const idDi = async (nome: Nome) => (await t.righe<{ id: string }>('select id from public.participants where nome = $1', [nome]))[0].id
const ultima = async () => (await t.righe<{ id: number; testo: string; tipo: string }>('select id, testo, tipo from public.activity order by id desc limit 1'))[0]
const q = (sql: string, p: unknown[] = []) => t.db.query(sql, p)

beforeEach(async () => { t = await creaDb(); await t.come('Aurora') }, 30000)

describe('passaporto', () => {
  it('quiz e sfide solo su luoghi veri (niente punti inventati)', async () => {
    await expect(t.db.query("select public.rispondi_quiz('luogo-finto-1', 0, true)")).rejects.toThrow(/luogo inesistente/)
    await expect(t.db.query("select public.invia_sfida('luogo-finto-1', 'x/1.jpg')")).rejects.toThrow(/luogo inesistente/)
  })

  it('timbro una volta sola, scritto nel registro, annullabile; vale 10 punti', async () => {
    await q("select public.check_in('chichen-itza', true)")
    const a = await ultima()
    expect(a.testo).toBe('Aurora ha timbrato il passaporto: Chichén Itzá')
    await q("select public.check_in('chichen-itza', false)")
    expect((await ultima()).id).toBe(a.id)
    expect(await t.righe("select slug, vicino from public.checkins")).toEqual([{ slug: 'chichen-itza', vicino: true }])
    expect((await punti('Aurora')).timbri).toBe(10)
    await t.come('Ciccio')
    await q('select public.annulla($1)', [a.id])
    expect(await t.righe('select * from public.checkins')).toEqual([])
  })

  it('luogo inesistente rifiutato', async () => {
    await expect(q("select public.check_in('non-esiste', false)")).rejects.toThrow(/luogo inesistente/)
  })
})

describe('quiz', () => {
  it('conta solo la prima risposta a ogni domanda; 5 punti per risposta giusta', async () => {
    await q("select public.rispondi_quiz('chichen-itza', 0, true)")
    await q("select public.rispondi_quiz('chichen-itza', 0, false)")
    await q("select public.rispondi_quiz('chichen-itza', 1, false)")
    expect((await punti('Aurora')).quiz).toBe(5)
    await expect(q("select public.rispondi_quiz('chichen-itza', 3, true)")).rejects.toThrow(/domanda/)
  })
})

describe('sfida fotografica', () => {
  it('15 punti per la foto, 2 per ogni cuore degli altri; il proprio cuore non vale', async () => {
    const [{ id }] = await t.righe<{ id: string }>("select public.invia_sfida('chichen-itza', 'sfide/a.jpg') as id")
    await expect(q('select public.cuore_sfida($1)', [id])).rejects.toThrow(/tua foto/)
    await t.come('Biagio'); await q('select public.cuore_sfida($1)', [id])
    await t.come('Vanessa'); await q('select public.cuore_sfida($1)', [id])
    expect((await punti('Aurora')).sfide).toBe(19)
    await q('select public.cuore_sfida($1)', [id])
    expect((await punti('Aurora')).sfide).toBe(17)
  })

  it('una sola foto per luogo: rimandarla la sostituisce', async () => {
    const [a] = await t.righe<{ id: string }>("select public.invia_sfida('chichen-itza', 'sfide/a.jpg') as id")
    const [b] = await t.righe<{ id: string }>("select public.invia_sfida('chichen-itza', 'sfide/b.jpg') as id")
    expect(b.id).toBe(a.id)
    expect(await t.righe('select foto from public.challenge_entries')).toEqual([{ foto: 'sfide/b.jpg' }])
  })
})

describe('parola del giorno', () => {
  it('vale 10 punti solo se un altro conferma; non ci si conferma da soli', async () => {
    await q("select public.ho_usato_parola('en-awesome')")
    expect((await punti('Aurora')).parole).toBe(0)
    await expect(q('select public.conferma_parola($1, $2)', [await idDi('Aurora'), 'en-awesome'])).rejects.toThrow(/un altro/)
    await t.come('Caterina')
    await q('select public.conferma_parola($1, $2)', [await idDi('Aurora'), 'en-awesome'])
    expect((await punti('Aurora')).parole).toBe(10)
    await expect(q('select public.conferma_parola($1, $2)', [await idDi('Biagio'), 'en-awesome'])).rejects.toThrow(/non l'ha usata/)
  })
})

describe('bingo', () => {
  const caselle = Array.from({ length: 25 }, (_, i) => `c${i}`)

  it('la cartella resta quella del primo giorno; deve avere 25 caselle diverse', async () => {
    await expect(q('select public.mia_cartella_bingo($1)', [caselle.slice(0, 24)])).rejects.toThrow(/25/)
    const [a] = await t.righe<{ c: string[] }>('select public.mia_cartella_bingo($1) as c', [caselle])
    const [b] = await t.righe<{ c: string[] }>('select public.mia_cartella_bingo($1) as c', [[...caselle].reverse()])
    expect(b.c).toEqual(a.c)
  })

  it('una riga completa vale 50 una volta sola, e registra quando', async () => {
    await q('select public.mia_cartella_bingo($1)', [caselle])
    for (const c of [0, 1, 2, 3]) await q('select public.segna_bingo($1, true)', [c])
    expect((await punti('Aurora')).bingo).toBe(0)
    await q('select public.segna_bingo(4, true)')
    await q('select public.segna_bingo(4, true)')
    const p = await punti('Aurora')
    expect(p.bingo).toBe(50)
    expect(p.prima_linea).not.toBeNull()
    for (const c of [6, 12, 18, 24]) await q('select public.segna_bingo($1, true)', [c])
    expect((await punti('Aurora')).bingo).toBe(100)
    await q('select public.segna_bingo(0, false)')
    expect((await punti('Aurora')).bingo).toBe(0)
    await expect(q('select public.segna_bingo(25, true)')).rejects.toThrow(/casella/)
  })
})

describe('colonna sonora', () => {
  it('si propongono brani; li toglie solo chi li ha proposti', async () => {
    const [{ id }] = await t.righe<{ id: string }>("select public.proponi_brano('mx', 3, 'La Bamba', 'Ritchie Valens', 'per il viaggio in auto') as id")
    expect(await t.righe('select titolo, artista from public.songs_proposed')).toEqual([{ titolo: 'La Bamba', artista: 'Ritchie Valens' }])
    await t.come('Biagio')
    await expect(q('select public.togli_brano($1)', [id])).rejects.toThrow(/solo chi/)
    await t.come('Aurora')
    await q('select public.togli_brano($1)', [id])
    expect(await t.righe('select * from public.songs_proposed')).toEqual([])
  })

  it('la playlist del giorno la imposta solo l\'admin, e solo con un link Spotify', async () => {
    await expect(q("select public.imposta_playlist('ny', 1, 'https://open.spotify.com/playlist/abc')")).rejects.toThrow(/solo admin/)
    await t.come('Ciccio')
    await expect(q("select public.imposta_playlist('ny', 1, 'https://esempio.com/x')")).rejects.toThrow(/Spotify/)
    await q("select public.imposta_playlist('ny', 1, 'https://open.spotify.com/playlist/abc')")
    await q("select public.imposta_playlist('ny', 1, null)")
    expect(await t.righe('select * from public.playlists')).toEqual([])
  })
})

describe('accessi', () => {
  it('niente scritture dirette; un dispositivo non collegato non vede nulla', async () => {
    await q("select public.check_in('chichen-itza', false)")
    await expect(q("insert into public.checkins (partecipante, slug) values ($1, 'tulum')", [await idDi('Aurora')])).rejects.toThrow()
    await t.come('sconosciuto')
    expect(await t.righe('select * from public.checkins')).toEqual([])
    await expect(q('select * from public.punteggi()')).rejects.toThrow(/non collegato/)
  })
})
