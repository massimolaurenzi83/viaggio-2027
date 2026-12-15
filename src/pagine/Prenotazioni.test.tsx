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

  it('l\'allegato si scarica con un link firmato e si vede dentro l\'app (su iPhone le finestre esterne restano bianche)', async () => {
    const api = apri()
    const open = vi.spyOn(window, 'open')
    const fetchFinto = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('%PDF', { status: 200, headers: { 'content-type': 'application/pdf' } }))
    URL.createObjectURL = vi.fn(() => 'blob:allegato'); URL.revokeObjectURL = vi.fn()
    await userEvent.click(await screen.findByRole('button', { name: /Apri allegato/ }))
    expect(api.linkAllegato).toHaveBeenCalledWith('a/conferma.pdf')
    expect(fetchFinto).toHaveBeenCalledWith('https://firmato/1')
    const visore = await screen.findByRole('dialog', { name: /Allegato/ })
    expect(within(visore).getByTitle(/Allegato/)).toHaveAttribute('src', 'blob:allegato')
    expect(open).not.toHaveBeenCalled()
    await userEvent.click(within(visore).getByRole('button', { name: 'Chiudi' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:allegato')
  })

  it('"Condividi o salva" passa il file al telefono', async () => {
    apri(apiPrenotazioniFinta({ lista: vi.fn(async () => [{ ...VOLO, allegato: 'a/foto.jpg' }]) }))
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('img', { status: 200, headers: { 'content-type': 'image/jpeg' } }))
    URL.createObjectURL = vi.fn(() => 'blob:foto'); URL.revokeObjectURL = vi.fn()
    const share = vi.fn(async () => {})
    Object.assign(navigator, { share, canShare: () => true })
    await userEvent.click(await screen.findByRole('button', { name: /Apri allegato/ }))
    const visore = await screen.findByRole('dialog', { name: /Allegato/ })
    expect(within(visore).getByRole('img', { name: /Allegato/ })).toHaveAttribute('src', 'blob:foto')
    await userEvent.click(within(visore).getByRole('button', { name: /Condividi o salva/ }))
    expect(share).toHaveBeenCalledWith({ files: [expect.any(File)] })
  })

  it('senza rete e senza copia in cache lo spiega', async () => {
    apri(apiPrenotazioniFinta({ lista: vi.fn(async () => [VOLO]), linkAllegato: vi.fn(async () => { throw new Error('offline') }) }))
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'))
    await userEvent.click(await screen.findByRole('button', { name: /Apri allegato/ }))
    expect(await screen.findByText(/la prima volta serve la rete/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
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
