import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Trailer from './Trailer'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta } from '../test/apiFinta'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p) }
})
const aggiorna = vi.fn()
let partecipante = { id: 'a', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: null as string | null, preferenze: {}, trailerVisto: false }
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante, aggiorna }) }))

function apri(api = apiFinta()) {
  const router = createMemoryRouter(
    [{ path: '/trailer', element: <Trailer /> }, { path: '/chi-sei', element: <p>chi sei</p> }, { path: '/', element: <p>home</p> }],
    { initialEntries: ['/trailer'] },
  )
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('Trailer', () => {
  it('parte dalla prima scena e con un tocco va avanti', async () => {
    apri()
    expect(screen.getByText('Estate 2027')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Scena successiva' }))
    expect(await screen.findByText(/5 viaggiatori/)).toBeInTheDocument()
  })

  it('"Salta" segna il trailer come visto e porta a "Chi sei" se manca l\'avatar', async () => {
    const api = apri()
    fireEvent.click(screen.getByRole('button', { name: /Salta/ }))
    await waitFor(() => expect(screen.getByText('chi sei')).toBeInTheDocument())
    expect(api.salvaProfilo).toHaveBeenCalledWith(expect.objectContaining({ trailerVisto: true, avatar: null }))
    expect(aggiorna).toHaveBeenCalledWith({ trailerVisto: true })
  })

  it('chi ha già l\'avatar torna alla Home', async () => {
    partecipante = { ...partecipante, avatar: 'sun', trailerVisto: true }
    apri()
    fireEvent.click(screen.getByRole('button', { name: /Salta/ }))
    await waitFor(() => expect(screen.getByText('home')).toBeInTheDocument())
  })
})
