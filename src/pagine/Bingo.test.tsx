import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import Bingo from './Bingo'

vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante: { id: 'id-aurora', nome: 'Aurora' } }) }))
const monta = (api = apiGiochiFinta()) => {
  const router = createMemoryRouter([{ path: '/', element: <Bingo /> }])
  render(<ApiGiochiProvider api={api}><RouterProvider router={router} /></ApiGiochiProvider>)
  return api
}

describe('Bingo', () => {
  it('fissa la cartella di 25 caselle alla prima apertura e la mostra', async () => {
    const api = monta()
    expect(await screen.findAllByRole('checkbox')).toHaveLength(25)
    expect(api.cartellaBingo).toHaveBeenCalledWith(expect.arrayContaining([expect.any(String)]))
    expect(vi.mocked(api.cartellaBingo).mock.calls[0][0]).toHaveLength(25)
  })

  it('segnare una casella la salva; una linea completa viene festeggiata', async () => {
    const caselle = Array.from({ length: 25 }, (_, i) => `Casella ${i}`)
    const api = monta(apiGiochiFinta({
      cartelle: [{ partecipante: ID.Aurora, caselle }],
      segni: [0, 1, 2, 3].map((casella) => ({ partecipante: ID.Aurora, casella })),
    }, { cartellaBingo: vi.fn(async () => caselle) }))
    expect(await screen.findByRole('checkbox', { name: 'Casella 0' })).toBeChecked()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Casella 4' }))
    expect(api.segnaBingo).toHaveBeenCalledWith(4, true)
    expect(await screen.findByText(/BINGO!/)).toBeInTheDocument()
  })
})
