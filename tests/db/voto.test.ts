// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { creaDb, NOMI } from './partecipanti'
import { ELENCO } from '../../src/contenuti/elenco'

type Db = Awaited<ReturnType<typeof creaDb>>
let t: Db

beforeEach(async () => {
  t = await creaDb()
}, 30000)

const vota = (slug: string, valore: number) => t.db.query('select public.vota($1, $2)', [slug, valore])
const slugDi = (paese: string) => ELENCO.filter((v) => v.paese === paese).map((v) => v.slug)

async function tuttiVotano(paese: string, valore = 3, tranne: string[] = []) {
  for (const nome of NOMI) {
    if (tranne.includes(nome)) continue
    await t.come(nome)
    for (const s of slugDi(paese)) await vota(s, valore)
  }
}

describe('vota e miei_voti', () => {
  it('salva il voto e lo aggiorna se si rivota', async () => {
    await t.come('Aurora')
    await vota('moma', 4)
    await vota('moma', 6)
    expect(await t.righe('select * from public.miei_voti()')).toEqual([{ slug: 'moma', valore: 6 }])
  })

  it('rifiuta valori fuori da 0–6 e luoghi inesistenti', async () => {
    await t.come('Aurora')
    await expect(vota('moma', 7)).rejects.toThrow()
    await expect(vota('non-esiste', 3)).rejects.toThrow(/luogo inesistente/)
  })

  it('a votazione chiusa non si vota', async () => {
    await t.come('Ciccio')
    await t.db.query('select public.imposta_voto(false, false)')
    await t.come('Aurora')
    await expect(vota('moma', 3)).rejects.toThrow(/votazione chiusa/)
  })

  it('un dispositivo non collegato non vota', async () => {
    await t.come('sconosciuto')
    await expect(vota('moma', 3)).rejects.toThrow(/non collegato/)
  })

  it('togli_voto cancella il proprio voto', async () => {
    await t.come('Biagio')
    await vota('moma', 2)
    await t.db.query("select public.togli_voto('moma')")
    expect(await t.righe('select * from public.miei_voti()')).toEqual([])
  })
})

describe('classifica', () => {
  it('somma stelle (1–5), imperdibile (6) e salto (0); a parità vince chi ha più imperdibili', async () => {
    // moma: 6 + 0 = 6 (1 imperdibile); broadway: 3 + 3 = 6 (0 imperdibili); central-park: 5 + 5 = 10
    await t.come('Ciccio')
    await vota('moma', 6); await vota('broadway', 3); await vota('central-park', 5)
    await t.come('Aurora')
    await vota('moma', 0); await vota('broadway', 3); await vota('central-park', 5)
    const r = await t.righe<{ slug: string; punteggio: number; imperdibili: number; votanti: number }>(
      "select slug, punteggio, imperdibili, votanti from public.classifica('ny') limit 3",
    )
    expect(r).toEqual([
      { slug: 'central-park', punteggio: 10, imperdibili: 0, votanti: 2 },
      { slug: 'moma', punteggio: 6, imperdibili: 1, votanti: 2 },
      { slug: 'broadway', punteggio: 6, imperdibili: 0, votanti: 2 },
    ])
  })

  it('riporta i voti di ciascuno con il nome', async () => {
    await t.come('Vanessa')
    await vota('moma', 4)
    const [r] = await t.righe<{ voti: { nome: string; valore: number }[] }>("select voti from public.classifica('ny') where slug = 'moma'")
    expect(r.voti).toEqual([{ nome: 'Vanessa', valore: 4 }])
  })

  it('i luoghi disattivati spariscono da classifica e avanzamento', async () => {
    await t.come('Ciccio')
    await vota('moma', 5)
    await t.db.query("select public.attiva_luogo('moma', false)")
    expect(await t.righe("select slug from public.classifica('ny') where slug = 'moma'")).toEqual([])
    const [a] = await t.righe<{ totale: number }>("select totale from public.avanzamento() where nome = 'Ciccio' and paese = 'ny'")
    expect(a.totale).toBe(slugDi('ny').length - 1)
  })
})

describe('voto segreto', () => {
  beforeEach(async () => {
    await t.come('Ciccio')
    await t.db.query('select public.imposta_voto(true, true)')
    await t.come('Aurora')
    await vota('moma', 6)
  })

  it('finché non hanno finito tutti nessuno vede i voti degli altri', async () => {
    await t.come('Ciccio')
    expect(await t.righe('select * from public.votes')).toEqual([])
    expect(await t.righe("select * from public.classifica('ny')")).toEqual([])
    const [s] = await t.righe<{ sbloccata_ny: boolean }>('select * from public.stato_voto()')
    expect(s.sbloccata_ny).toBe(false)
  })

  it('i propri voti restano visibili', async () => {
    await t.come('Aurora')
    expect((await t.righe('select slug from public.votes')).length).toBe(1)
  })

  it('quando tutti hanno votato tutto il paese la classifica si sblocca', async () => {
    await tuttiVotano('ny')
    await t.come('Ciccio')
    expect((await t.righe("select * from public.classifica('ny')")).length).toBe(slugDi('ny').length)
    const [s] = await t.righe<{ sbloccata_ny: boolean; sbloccata_mx: boolean }>('select * from public.stato_voto()')
    expect(s).toMatchObject({ sbloccata_ny: true, sbloccata_mx: false })
  })

  it("l'avanzamento è sempre visibile", async () => {
    await t.come('Ciccio')
    const [a] = await t.righe<{ votati: number }>("select votati from public.avanzamento() where nome = 'Aurora' and paese = 'ny'")
    expect(a.votati).toBe(1)
  })
})

describe('jolly', () => {
  it('uno per paese: il secondo sostituisce il primo', async () => {
    await t.come('Aurora')
    await t.db.query("select public.usa_jolly('moma')")
    await t.db.query("select public.usa_jolly('coney-island')")
    await t.db.query("select public.usa_jolly('holbox')")
    await t.comeAmministratoreDb()
    expect(await t.righe('select paese, slug from public.jokers order by paese')).toEqual([
      { paese: 'mx', slug: 'holbox' },
      { paese: 'ny', slug: 'coney-island' },
    ])
  })

  it('il jolly compare in classifica e si può togliere', async () => {
    await t.come('Aurora')
    await t.db.query("select public.usa_jolly('moma')")
    let [r] = await t.righe<{ jolly: string[] }>("select jolly from public.classifica('ny') where slug = 'moma'")
    expect(r.jolly).toEqual(['Aurora'])
    await t.db.query("select public.togli_jolly('ny')")
    ;[r] = await t.righe<{ jolly: string[] }>("select jolly from public.classifica('ny') where slug = 'moma'")
    expect(r?.jolly ?? []).toEqual([])
  })
})

describe('admin e profilo', () => {
  it('tutti i partecipanti sanno quali luoghi sono disattivati (escono dal mazzo)', async () => {
    await t.come('Ciccio')
    await t.db.query("select public.attiva_luogo('moma', false)")
    await t.come('Aurora')
    expect(await t.righe('select * from public.luoghi_disattivati() as slug')).toEqual([{ slug: 'moma' }])
    await t.come('sconosciuto')
    expect(await t.righe('select * from public.luoghi_disattivati() as slug')).toEqual([])
  })

  it('solo Ciccio cambia le impostazioni del voto e attiva i luoghi', async () => {
    await t.come('Biagio')
    await expect(t.db.query('select public.imposta_voto(true, true)')).rejects.toThrow(/solo admin/)
    await expect(t.db.query("select public.attiva_luogo('moma', false)")).rejects.toThrow(/solo admin/)
  })

  it('nessuno scrive direttamente nelle tabelle', async () => {
    await t.come('Ciccio')
    await expect(t.db.query("insert into public.votes (participant_id, slug, valore) select id, 'moma', 6 from public.participants limit 1")).rejects.toThrow()
    await expect(t.db.query('update public.settings set voto_segreto = true')).rejects.toThrow()
    await expect(t.db.query("insert into public.jokers (participant_id, paese, slug) select id, 'ny', 'moma' from public.participants limit 1")).rejects.toThrow()
  })

  it('salva_profilo salva avatar, colore, preferenze e trailer visto; chi_sono li restituisce', async () => {
    await t.come('Aurora')
    await t.db.query("select public.salva_profilo('camera', '#28E0C8', '{\"audioguida\":\"express\"}'::jsonb, true)")
    const [p] = await t.righe('select nome, colore, avatar, preferenze, trailer_visto from public.chi_sono()')
    expect(p).toEqual({ nome: 'Aurora', colore: '#28E0C8', avatar: 'camera', preferenze: { audioguida: 'express' }, trailer_visto: true })
  })

  it('il colore deve essere un esadecimale', async () => {
    await t.come('Aurora')
    await expect(t.db.query("select public.salva_profilo('camera', 'rosso', '{}'::jsonb, true)")).rejects.toThrow()
  })
})

describe('seed dei luoghi', () => {
  it('la migrazione contiene tutti e soli i luoghi di ELENCO, con paese e categoria', async () => {
    await t.comeAmministratoreDb()
    const r = await t.righe<{ slug: string; nome: string; paese: string; categoria: string }>('select slug, nome, paese, categoria from public.places order by ordine')
    expect(r).toEqual(ELENCO.map((v) => ({ slug: v.slug, nome: v.nome, paese: v.paese, categoria: v.categoria })))
  })

  it('il seed nella migrazione è quello generato dallo script', async () => {
    const sql = readFileSync('supabase/migrations/20261215000001_voto.sql', 'utf8')
    const { sqlSeed } = await import('../../scripts/seed-luoghi.mjs')
    expect(sql).toContain(sqlSeed())
  })
})
