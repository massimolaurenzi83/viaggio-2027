import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Admin from './Admin'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta } from '../test/apiFinta'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})
let isAdmin = true
vi.mock('../lib/SessioneContext', () => ({
  useSessione: () => ({ partecipante: { id: 'c', nome: 'Ciccio', colore: '#FF4FA0', isAdmin, avatar: 'plane', preferenze: {}, trailerVisto: true } }),
}))

function apri(api = apiFinta({ luoghiAdmin: vi.fn(async () => [{ slug: 'pizza', paese: 'ny', categoria: 'cibo', attivo: true }]) })) {
  const router = createMemoryRouter([{ path: '/admin', element: <Admin /> }], { initialEntries: ['/admin'] })
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('Admin', () => {
  it('chi non è admin vede solo un avviso', () => {
    isAdmin = false
    apri()
    expect(screen.getByText(/Solo per Ciccio/)).toBeInTheDocument()
    isAdmin = true
  })

  it('accende il voto segreto e chiude la votazione', async () => {
    const api = apri()
    fireEvent.click(await screen.findByRole('switch', { name: /Voto segreto/ }))
    await waitFor(() => expect(api.impostaVoto).toHaveBeenCalledWith(true, true))
    fireEvent.click(screen.getByRole('switch', { name: /Votazione aperta/ }))
    await waitFor(() => expect(api.impostaVoto).toHaveBeenLastCalledWith(false, false))
  })

  it('disattiva un luogo', async () => {
    const api = apri()
    fireEvent.click(await screen.findByRole('switch', { name: 'Pizza newyorkese' }))
    await waitFor(() => expect(api.attivaLuogo).toHaveBeenCalledWith('pizza', false))
  })

  it("mostra l'avanzamento di tutti", async () => {
    apri()
    expect(await screen.findByText('Biagio')).toBeInTheDocument()
    expect(screen.getByText('NY 1/2 · MX 0/1')).toBeInTheDocument()
  })
})
