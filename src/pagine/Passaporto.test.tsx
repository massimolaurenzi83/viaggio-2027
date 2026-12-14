import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import Passaporto from './Passaporto'

vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante: { id: 'id-aurora', nome: 'Aurora', colore: '#FF2E88' } }) }))

const TIMBRI = [
  { partecipante: ID.Aurora, slug: 'empire-state-building', vicino: true, il: '2027-08-16T14:00:00Z' },
  { partecipante: ID.Biagio, slug: 'chichen-itza', vicino: false, il: '2027-08-22T15:00:00Z' },
]
function monta() {
  const router = createMemoryRouter([{ path: '/', element: <Passaporto /> }])
  render(
    <ApiItinerarioProvider api={apiItinerarioFinta()}>
      <ApiGiochiProvider api={apiGiochiFinta({ timbri: TIMBRI })}><RouterProvider router={router} /></ApiGiochiProvider>
    </ApiItinerarioProvider>,
  )
}

describe('Passaporto', () => {
  it('mostra i miei timbri sui luoghi dell\'itinerario e i traguardi', async () => {
    monta()
    const pagina = await screen.findByRole('region', { name: 'Timbri New York' })
    expect(within(pagina).getByRole('img', { name: /Empire State Building: timbrato il 16\/8/ })).toBeInTheDocument()
    expect(within(pagina).getAllByRole('img', { name: /non ancora timbrato/ }).length).toBeGreaterThan(0)
    expect(within(screen.getByRole('region', { name: 'Traguardi' })).getByText('🏅 Primo timbro')).toBeInTheDocument()
  })

  it('si guarda il passaporto di un altro e l\'altra pagina del paese', async () => {
    monta()
    await userEvent.click(await screen.findByRole('radio', { name: 'Biagio' }))
    await userEvent.click(screen.getByRole('tab', { name: 'Messico' }))
    const pagina = screen.getByRole('region', { name: 'Timbri Messico' })
    expect(within(pagina).getByRole('img', { name: /Chichén Itzá: timbrato il 22\/8/ })).toBeInTheDocument()
  })
})
