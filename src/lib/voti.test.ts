import { describe, expect, it, vi } from 'vitest'
import { creaApiVoti, ErroreVotazioneChiusa, etichettaValore, mazzo } from './voti'
import { ErroreServer } from './sessione'
import { TUTTI } from '../test/luoghiFinti'

describe('etichettaValore', () => {
  it('salto, stelle e imperdibile', () => {
    expect(etichettaValore(0)).toBe('Salto')
    expect(etichettaValore(3)).toBe('3 stelle')
    expect(etichettaValore(1)).toBe('1 stella')
    expect(etichettaValore(6)).toBe('Imperdibile')
  })
})

describe('mazzo', () => {
  it('prima i luoghi poi i cibi del paese; con "soloDaVotare" salta quelli già votati', () => {
    expect(mazzo(TUTTI, 'ny', new Map()).map((l) => l.slug)).toEqual(['empire-state-building', 'pizza'])
    expect(mazzo(TUTTI, 'ny', new Map([['empire-state-building', 4]]), true).map((l) => l.slug)).toEqual(['pizza'])
    expect(mazzo(TUTTI, 'mx', new Map()).map((l) => l.slug)).toEqual(['cenote-suytun'])
  })

  it('esclude i luoghi disattivati', () => {
    expect(mazzo(TUTTI, 'ny', new Map(), false, new Set(['pizza'])).map((l) => l.slug)).toEqual(['empire-state-building'])
  })
})

function clientFinto(risposte: Record<string, { data?: unknown; error?: { message: string } } | Error>) {
  return {
    rpc: vi.fn(async (nome: string) => {
      const r = risposte[nome]
      if (r instanceof Error) throw r
      return { data: r?.data ?? null, error: r?.error ?? null }
    }),
  }
}

describe('creaApiVoti', () => {
  it('vota chiama la funzione del database con slug e valore', async () => {
    const c = clientFinto({ vota: {} })
    await creaApiVoti(c).vota('moma', 6)
    expect(c.rpc).toHaveBeenCalledWith('vota', { p_slug: 'moma', p_valore: 6 })
  })

  it('"votazione chiusa" diventa ErroreVotazioneChiusa; la rete assente ErroreServer', async () => {
    await expect(creaApiVoti(clientFinto({ vota: { error: { message: 'votazione chiusa' } } })).vota('moma', 3)).rejects.toBeInstanceOf(ErroreVotazioneChiusa)
    await expect(creaApiVoti(clientFinto({ vota: new TypeError('Failed to fetch') })).vota('moma', 3)).rejects.toBeInstanceOf(ErroreServer)
  })

  it('mieiVoti restituisce una mappa slug → valore', async () => {
    const c = clientFinto({ miei_voti: { data: [{ slug: 'moma', valore: 5 }, { slug: 'pizza', valore: 0 }] } })
    expect(await creaApiVoti(c).mieiVoti()).toEqual(new Map([['moma', 5], ['pizza', 0]]))
  })

  it('stato converte i nomi delle colonne', async () => {
    const c = clientFinto({ stato_voto: { data: [{ voto_segreto: true, votazione_aperta: false, sbloccata_ny: true, sbloccata_mx: false }] } })
    expect(await creaApiVoti(c).stato()).toEqual({ votoSegreto: true, votazioneAperta: false, sbloccata: { ny: true, mx: false } })
  })

  it('avanzamento raggruppa per persona', async () => {
    const c = clientFinto({ avanzamento: { data: [
      { participant_id: 'a', nome: 'Aurora', colore: '#FF7A3D', avatar: 'camera', paese: 'ny', votati: 7, totale: 31 },
      { participant_id: 'a', nome: 'Aurora', colore: '#FF7A3D', avatar: 'camera', paese: 'mx', votati: 0, totale: 60 },
    ] } })
    expect(await creaApiVoti(c).avanzamento()).toEqual([
      { id: 'a', nome: 'Aurora', colore: '#FF7A3D', avatar: 'camera', ny: { votati: 7, totale: 31 }, mx: { votati: 0, totale: 60 } },
    ])
  })
})
