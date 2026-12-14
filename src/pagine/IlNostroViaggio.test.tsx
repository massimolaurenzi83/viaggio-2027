import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { ApiAlbumProvider } from '../lib/ApiAlbumContext'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import { apiGiochiFinta } from '../test/apiGiochiFinta'
import { apiAlbumFinta } from '../test/apiAlbumFinta'
import IlNostroViaggio from './IlNostroViaggio'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

function apri() {
  const router = createMemoryRouter([{ path: '/', element: <IlNostroViaggio automatico={false} /> }])
  render(
    <ApiItinerarioProvider api={apiItinerarioFinta()}><ApiGiochiProvider api={apiGiochiFinta()}><ApiAlbumProvider api={apiAlbumFinta()}>
      <RouterProvider router={router} />
    </ApiAlbumProvider></ApiGiochiProvider></ApiItinerarioProvider>,
  )
}

describe('Il nostro viaggio', () => {
  it('parte dalla prima diapositiva e un tocco a destra va avanti, a sinistra indietro', async () => {
    apri()
    expect(await screen.findByRole('heading', { name: 'Il nostro viaggio' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    expect(await screen.findByText('Abbiamo percorso')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Indietro' }))
    expect(await screen.findByRole('heading', { name: 'Il nostro viaggio' })).toBeInTheDocument()
  })

  it('le pagelle ci sono per tutti', async () => {
    apri()
    await screen.findByRole('heading', { name: 'Il nostro viaggio' })
    for (let i = 0; i < 30 && !screen.queryByText(/voto 10/); i++) await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    expect(screen.getByText(/voto 10/)).toBeInTheDocument()
  })

  it('su un telefono che non sa registrare video lo dice, e il filmato resta guardabile', async () => {
    apri()
    await userEvent.click(await screen.findByRole('button', { name: /Salva il video/ }))
    expect(await screen.findByRole('status')).toHaveTextContent(/video non disponibile su questo telefono/)
    expect(screen.getByRole('heading', { name: 'Il nostro viaggio' })).toBeInTheDocument()
  })
})
