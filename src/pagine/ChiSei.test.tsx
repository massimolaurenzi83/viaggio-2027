import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import ChiSei from './ChiSei'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta } from '../test/apiFinta'

const aggiorna = vi.fn()
const partecipante = { id: 'a', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: null, preferenze: {}, trailerVisto: true }
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante, aggiorna }), useSessioneOpzionale: () => null }))

function apri(api = apiFinta()) {
  const router = createMemoryRouter(
    [{ path: '/chi-sei', element: <ChiSei /> }, { path: '/vota/:paese', element: <p>pagina voto</p> }],
    { initialEntries: ['/chi-sei'] },
  )
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('Chi sei', () => {
  it('saluta per nome; senza avatar "Avanti" è disattivato', () => {
    apri()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ciao Aurora')
    expect(screen.getByRole('button', { name: /Avanti/ })).toBeDisabled()
  })

  it('salva avatar, colore e preferenze e passa al voto di New York', async () => {
    const api = apri()
    fireEvent.click(screen.getByRole('radio', { name: 'Macchina fotografica' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Colore #28E0C8' }))
    fireEvent.click(screen.getByRole('switch', { name: /Parole del giorno/ }))
    fireEvent.click(screen.getByRole('switch', { name: /Consigli del venerdì/ }))
    fireEvent.click(screen.getByRole('switch', { name: /Promemoria per la partenza/ }))
    fireEvent.click(screen.getByRole('radio', { name: 'Express' }))
    fireEvent.click(screen.getByRole('button', { name: /Avanti/ }))
    await waitFor(() => expect(screen.getByText('pagina voto')).toBeInTheDocument())
    expect(api.salvaProfilo).toHaveBeenCalledWith({
      avatar: 'camera',
      colore: '#28E0C8',
      preferenze: { notifiche: true, parole: false, promemoria: true, consigli: false, partenza: false, posizione: false, audioguida: 'express' },
      trailerVisto: true,
    })
    expect(aggiorna).toHaveBeenCalledWith(expect.objectContaining({ avatar: 'camera', colore: '#28E0C8' }))
  })

  it('se il salvataggio fallisce mostra un messaggio e resta sulla pagina', async () => {
    apri(apiFinta({ salvaProfilo: vi.fn(async () => { throw new Error('rete') }) }))
    fireEvent.click(screen.getByRole('radio', { name: 'Sole' }))
    fireEvent.click(screen.getByRole('button', { name: /Avanti/ }))
    expect(await screen.findByText(/Non riesco a salvare/)).toBeInTheDocument()
  })
})
