import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiAlbumProvider } from '../lib/ApiAlbumContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiAlbumFinta } from '../test/apiAlbumFinta'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import type { Partecipante } from '../lib/sessione'
import Cartolina from './Cartolina'

const crea = vi.fn(async (_foto: Blob, _dati: unknown) => new Blob(['cartolina'], { type: 'image/jpeg' }))
vi.mock('../cartoline/disegna', () => ({ creaCartolina: (f: Blob, d: unknown) => crea(f, d) }))

const io: Partecipante = { id: 'c', nome: 'Ciccio', colore: '#FF4FA0', isAdmin: true, avatar: 'map', preferenze: {}, trailerVisto: true }

function apri(album = apiAlbumFinta()) {
  const router = createMemoryRouter([{ path: '/cartolina', element: <Cartolina partecipante={io} /> }], { initialEntries: ['/cartolina'] })
  render(
    <ApiItinerarioProvider api={apiItinerarioFinta()}><ApiAlbumProvider api={album}>
      <RouterProvider router={router} />
    </ApiAlbumProvider></ApiItinerarioProvider>,
  )
  return album
}
const scegliFoto = () => fireEvent.change(screen.getByLabelText(/Scatta o scegli una foto/), {
  target: { files: [new File(['x'], 'foto.jpg', { type: 'image/jpeg' })] },
})

beforeEach(() => {
  crea.mockClear()
  URL.createObjectURL = vi.fn(() => 'blob:anteprima')
  URL.revokeObjectURL = vi.fn()
})

describe('Cartolina', () => {
  it('con foto, luogo e messaggio crea la cartolina firmata e mostra l\'anteprima', async () => {
    apri()
    expect(screen.getByRole('button', { name: /Crea la cartolina/ })).toBeDisabled()
    scegliFoto()
    fireEvent.change(screen.getByLabelText(/Timbro/), { target: { value: 'moma' } })
    fireEvent.change(screen.getByLabelText(/Il tuo messaggio/), { target: { value: 'Ciao nonna!' } })
    fireEvent.click(screen.getByRole('button', { name: /Crea la cartolina/ }))
    expect(await screen.findByRole('img', { name: /Anteprima della cartolina/ })).toHaveAttribute('src', 'blob:anteprima')
    expect(crea).toHaveBeenCalledWith(expect.any(File), expect.objectContaining({
      timbro: { titolo: 'MoMA', sotto: 'New York', fuso: 'America/New_York' }, messaggio: 'Ciao nonna!', firma: 'Ciccio', colore: '#FF4FA0',
    }))
  })

  it('senza luogo il timbro è "Da casa" con il conto alla rovescia', async () => {
    apri()
    scegliFoto()
    fireEvent.click(screen.getByRole('button', { name: /Crea la cartolina/ }))
    await waitFor(() => expect(crea).toHaveBeenCalled())
    expect((crea.mock.calls[0][1] as { timbro: { titolo: string } }).timbro.titolo).toBe('Da casa')
  })

  it('"Manda" apre la condivisione del telefono e poi la salva nell\'album', async () => {
    const share = vi.fn(async () => {})
    Object.assign(navigator, { share, canShare: () => true })
    const album = apri()
    scegliFoto()
    fireEvent.change(screen.getByLabelText(/Timbro/), { target: { value: 'moma' } })
    fireEvent.click(screen.getByRole('button', { name: /Crea la cartolina/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Manda/ }))
    await waitFor(() => expect(share).toHaveBeenCalledWith(expect.objectContaining({ files: [expect.any(File)] })))
    await waitFor(() => expect(album.carica).toHaveBeenCalledWith(expect.any(Blob), expect.objectContaining({ slug: 'moma' })))
    expect(await screen.findByText(/Salvata anche nell'album/)).toBeInTheDocument()
  })

  it('condivisione annullata: niente album', async () => {
    Object.assign(navigator, { share: vi.fn(async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }) }), canShare: () => true })
    const album = apri()
    scegliFoto()
    fireEvent.click(screen.getByRole('button', { name: /Crea la cartolina/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Manda/ }))
    await new Promise((r) => setTimeout(r, 20))
    expect(album.carica).not.toHaveBeenCalled()
  })

  it('se il telefono non sa condividere immagini, si scarica', async () => {
    Object.assign(navigator, { share: undefined, canShare: undefined })
    apri()
    scegliFoto()
    fireEvent.click(screen.getByRole('button', { name: /Crea la cartolina/ }))
    expect(await screen.findByRole('link', { name: /Scarica la cartolina/ })).toHaveAttribute('download')
  })
})
