import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Prenotazioni from './Prenotazioni'
import { ApiPrenotazioniProvider } from '../lib/ApiPrenotazioniContext'
import { apiPrenotazioniFinta, VOLO } from '../test/apiPrenotazioniFinta'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

function apri(api = apiPrenotazioniFinta({ lista: vi.fn(async () => [VOLO]) })) {
  const router = createMemoryRouter([{ path: '/prenotazioni', element: <Prenotazioni /> }], { initialEntries: ['/prenotazioni'] })
  render(<ApiPrenotazioniProvider api={api}><RouterProvider router={router} /></ApiPrenotazioniProvider>)
  return api
}

describe('Prenotazioni', () => {
  it('raggruppa per giorno e mostra orari e codice', async () => {
    apri()
    const giorno = await screen.findByRole('region', { name: 'domenica 15 agosto' })
    const carta = within(giorno).getByRole('article', { name: 'Volo AZ610 FCO → JFK' })
    expect(within(carta).getByText('10:30')).toBeInTheDocument()
    expect(within(carta).getByRole('button', { name: 'Copia il codice ABC12D' })).toBeInTheDocument()
  })

  it('l\'allegato si scarica con un link firmato e si apre in una nuova finestra', async () => {
    const api = apri()
    const finestra = { location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockImplementation(() => finestra as unknown as Window)
    const fetchFinto = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(new Blob(['%PDF']), { status: 200 }))
    URL.createObjectURL = vi.fn(() => 'blob:allegato')
    await userEvent.click(await screen.findByRole('button', { name: /Apri allegato/ }))
    expect(api.linkAllegato).toHaveBeenCalledWith('a/conferma.pdf')
    expect(fetchFinto).toHaveBeenCalledWith('https://firmato/1')
    await vi.waitFor(() => expect(finestra.location.href).toBe('blob:allegato'))
  })

  it('senza rete e senza copia in cache lo spiega', async () => {
    apri(apiPrenotazioniFinta({ lista: vi.fn(async () => [VOLO]), linkAllegato: vi.fn(async () => { throw new Error('offline') }) }))
    const finestra = { location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockImplementation(() => finestra as unknown as Window)
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'))
    await userEvent.click(await screen.findByRole('button', { name: /Apri allegato/ }))
    expect(await screen.findByText(/la prima volta serve la rete/)).toBeInTheDocument()
    expect(finestra.close).toHaveBeenCalled()
  })

  it('togliere chiama il server', async () => {
    const api = apri()
    await userEvent.click(await screen.findByRole('button', { name: 'Togli Volo AZ610 FCO → JFK' }))
    expect(api.togli).toHaveBeenCalledWith('p1')
  })

  it('lista vuota', async () => {
    apri(apiPrenotazioniFinta())
    expect(await screen.findByText(/Ancora nessuna prenotazione/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Aggiungi/ })).toHaveAttribute('href', '/prenotazioni/nuova')
  })
})
