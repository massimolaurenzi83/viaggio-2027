import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Itinerario from './Itinerario'
import { ApiPrenotazioniProvider } from '../lib/ApiPrenotazioniContext'
import { apiPrenotazioniFinta } from '../test/apiPrenotazioniFinta'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiFinta, STATO_APERTO } from '../test/apiFinta'
import { apiItinerarioFinta, IMPOSTAZIONI, VOCI } from '../test/apiItinerarioFinta'
import type { RigaClassifica } from '../lib/voti'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return {
    LUOGHI: TUTTI,
    luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s),
    luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p),
  }
})
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante: { id: 'c', nome: 'Ciccio' } }) }))

const CLASSIFICA: RigaClassifica[] = [
  { slug: 'empire-state-building', categoria: 'luogo', punteggio: 18, imperdibili: 1, votanti: 5, jolly: [], voti: [{ nome: 'Ciccio', valore: 6 }, { nome: 'Aurora', valore: 5 }] },
  { slug: 'pizza', categoria: 'cibo', punteggio: 7, imperdibili: 0, votanti: 5, jolly: [], voti: [{ nome: 'Biagio', valore: 4 }] },
]

function apri({ voti = apiFinta({ classifica: vi.fn(async () => CLASSIFICA) }), it = apiItinerarioFinta() } = {}) {
  const router = createMemoryRouter([{ path: '/itinerario/:paese', element: <Itinerario /> }], { initialEntries: ['/itinerario/ny'] })
  render(
    <ApiVotiProvider api={voti}><ApiItinerarioProvider api={it}><ApiPrenotazioniProvider api={apiPrenotazioniFinta()}><RouterProvider router={router} /></ApiPrenotazioniProvider></ApiItinerarioProvider></ApiVotiProvider>,
  )
  return { voti, it }
}

describe('Itinerario', () => {
  it('genera dai voti e salva tappe e punteggi del momento', async () => {
    const { it: api } = apri()
    await userEvent.click(await screen.findByRole('button', { name: /Genera l'itinerario/ }))
    expect(api.salva).toHaveBeenCalledTimes(1)
    const [paese, tappe, punteggi] = vi.mocked(api.salva).mock.calls[0] as unknown as [string, { slug: string; momento: string }[], Record<string, number>]
    expect(paese).toBe('ny')
    expect(tappe.map((t) => t.slug).sort()).toEqual(['empire-state-building', 'pizza'])
    expect(punteggi).toEqual({ 'empire-state-building': 18, pizza: 7 })
  })

  it('se i voti non si leggono lo dice e non genera un itinerario vuoto', async () => {
    const { it: api } = apri({ voti: apiFinta({ classifica: vi.fn(async () => { throw new Error('rete') }) }) })
    expect(await screen.findByRole('alert')).toHaveTextContent(/Non riesco a leggere i voti/)
    expect(screen.queryByRole('button', { name: /Genera l'itinerario/ })).toBeNull()
    expect(api.salva).not.toHaveBeenCalled()
  })

  it('le copertine mostrano giorno e data (15/08/2027 è domenica)', async () => {
    apri({ it: apiItinerarioFinta({ voci: vi.fn(async () => VOCI) }) })
    expect(await screen.findByRole('link', { name: 'Giorno 1, dom 15 agosto' })).toHaveAttribute('href', '/giorno/ny/1')
    expect(screen.getByRole('link', { name: 'Giorno 4, mer 18 agosto' })).toBeInTheDocument()
    expect(screen.getByText('2 tappe')).toBeInTheDocument()
  })

  it('se esiste già chiede conferma prima di rigenerare', async () => {
    const { it: api } = apri({ it: apiItinerarioFinta({ voci: vi.fn(async () => VOCI) }) })
    await userEvent.click(await screen.findByRole('button', { name: /Rigenera/ }))
    expect(api.salva).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Sì, rigenera' }))
    expect(api.salva).toHaveBeenCalledTimes(1)
  })

  it('avvisa quando i voti sono cambiati dopo la generazione', async () => {
    const it2 = apiItinerarioFinta({
      voci: vi.fn(async () => VOCI),
      impostazioni: vi.fn(async () => ({ ...IMPOSTAZIONI, generato: { ny: { il: '2027-01-01', voti: { 'empire-state-building': 12 } } } })),
    })
    apri({ it: it2 })
    expect(await screen.findByText(/I voti sono cambiati/)).toBeInTheDocument()
  })

  it('con voto segreto non ancora sbloccato non si genera', async () => {
    apri({ voti: apiFinta({ classifica: vi.fn(async () => []), stato: vi.fn(async () => ({ ...STATO_APERTO, votoSegreto: true, sbloccata: { ny: false, mx: false } })) }) })
    expect(await screen.findByText(/si genera quando hanno votato tutti/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Genera/ })).not.toBeInTheDocument()
  })

  it('cambiare il ritmo lo salva', async () => {
    const { it: api } = apri()
    await userEvent.click(await screen.findByRole('radio', { name: /Intenso/ }))
    expect(api.impostaViaggio).toHaveBeenCalledWith('2027-08-15', 'intenso', 'ny-mx')
  })

  it('mostra un avviso quando un altro modifica, non per le proprie modifiche', async () => {
    const { it: api } = apri()
    await screen.findByRole('button', { name: /Genera/ })
    act(() => api.arriva({ id: 9, chi: 'c', quando: '', tipo: 'sposta', testo: 'Ciccio ha spostato MoMA', annullata: false }))
    expect(screen.queryByText('Ciccio ha spostato MoMA')).not.toBeInTheDocument()
    act(() => api.arriva({ id: 10, chi: 'v', quando: '', tipo: 'sposta', testo: 'Vanessa ha spostato Coney Island a lunedì sera', annullata: false }))
    expect(await screen.findByRole('status')).toHaveTextContent('Vanessa ha spostato Coney Island a lunedì sera')
  })
})
