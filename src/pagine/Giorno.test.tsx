import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Giorno from './Giorno'
import { ApiPrenotazioniProvider } from '../lib/ApiPrenotazioniContext'
import { apiPrenotazioniFinta } from '../test/apiPrenotazioniFinta'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiItinerarioFinta, VOCI } from '../test/apiItinerarioFinta'
import type { Voce } from '../lib/itinerario'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return {
    LUOGHI: TUTTI,
    luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s),
    luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p),
  }
})
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante: { id: 'c', nome: 'Ciccio' } }) }))
vi.mock('../componenti/MappaGiorno', () => ({
  default: ({ luoghi }: { luoghi: { nome: string }[] }) => <div data-testid="mappa">{luoghi.map((l) => l.nome).join(' → ')}</div>,
}))

const DUE_MATTINA: Voce[] = [
  { ...VOCI[0] },
  { id: 'v3', paese: 'ny', giorno: 1, momento: 'mattina', slug: 'pizza', ordine: 1, motivo: 'A pranzo', aggiornatoDa: 'c' },
]

function apri(api = apiItinerarioFinta({ voci: vi.fn(async () => VOCI) }), percorso = '/giorno/ny/1') {
  const router = createMemoryRouter([{ path: '/giorno/:paese/:n', element: <Giorno /> }], { initialEntries: [percorso] })
  render(<ApiItinerarioProvider api={api}><ApiPrenotazioniProvider api={apiPrenotazioniFinta()}><RouterProvider router={router} /></ApiPrenotazioniProvider></ApiItinerarioProvider>)
  return api
}

describe('Giorno', () => {
  it('mostra data, mattina/pomeriggio/sera con le tappe, il motivo e la mappa nell\'ordine', async () => {
    apri()
    expect(await screen.findByRole('heading', { name: 'Giorno 1' })).toBeInTheDocument()
    expect(screen.getByText('dom 15 agosto')).toBeInTheDocument()
    const mattina = screen.getByRole('region', { name: 'Mattina' })
    expect(await within(mattina).findByRole('article', { name: 'Empire State Building' })).toBeInTheDocument()
    expect(within(mattina).getByText(/18 punti/)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Pomeriggio' })).getByText('Pizza newyorkese')).toBeInTheDocument()
    expect(await screen.findByTestId('mappa')).toHaveTextContent('Empire State Building → Pizza newyorkese')
  })

  it('"Portami lì" apre la mappa del telefono', async () => {
    apri()
    const link = (await screen.findAllByRole('link', { name: /Portami lì/ }))[0]
    expect(link).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=Empire%20State%20Building%2C%20New%20York')
  })

  it('"Sposta" apre il foglio e sposta la tappa nel giorno e momento scelti', async () => {
    const api = apri()
    await userEvent.click(await screen.findByRole('button', { name: 'Sposta Empire State Building' }))
    const foglio = screen.getByRole('dialog', { name: 'Sposta la tappa' })
    await userEvent.click(within(foglio).getByRole('button', { name: /Giorno 3\s*Sera/ }))
    expect(api.sposta).toHaveBeenCalledWith('v1', 3, 'sera', 0)
  })

  it('le frecce riordinano nello stesso momento', async () => {
    const api = apri(apiItinerarioFinta({ voci: vi.fn(async () => DUE_MATTINA) }))
    await userEvent.click(await screen.findByRole('button', { name: 'Pizza newyorkese prima' }))
    expect(api.riordina).toHaveBeenCalledWith('ny', 1, 'mattina', ['v3', 'v1'])
  })

  it('"Togli" e "Aggiungi un luogo"', async () => {
    const api = apri(apiItinerarioFinta({ voci: vi.fn(async () => [VOCI[0]]) }))
    await userEvent.click(await screen.findByRole('button', { name: 'Togli Empire State Building' }))
    expect(api.togli).toHaveBeenCalledWith('v1')
    await userEvent.click(screen.getByRole('button', { name: /Aggiungi un luogo la sera/ }))
    const foglio = screen.getByRole('dialog', { name: 'Aggiungi un luogo' })
    expect(within(foglio).queryByText('Empire State Building')).not.toBeInTheDocument()
    await userEvent.click(within(foglio).getByRole('button', { name: /Pizza newyorkese/ }))
    expect(api.aggiungi).toHaveBeenCalledWith('ny', 'pizza', 1, 'sera')
  })

  it('se il salvataggio fallisce lo dice', async () => {
    apri(apiItinerarioFinta({ voci: vi.fn(async () => VOCI), togli: vi.fn(async () => { throw new Error('rete') }) }))
    await userEvent.click(await screen.findByRole('button', { name: 'Togli Empire State Building' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Modifica non salvata/)
  })
})
