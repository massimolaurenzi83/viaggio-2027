import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import { parolaDelGiorno } from '../giochi/parole'
import Parole from './Parole'

vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante: { id: 'id-aurora', nome: 'Aurora' } }) }))
vi.mock('../giochi/parole', async (originale) => ({ ...(await originale<typeof import('../giochi/parole')>()), oggi: () => '2027-08-16' }))

function monta(api = apiGiochiFinta()) {
  const router = createMemoryRouter([{ path: '/', element: <Parole /> }])
  render(<ApiItinerarioProvider api={apiItinerarioFinta()}><ApiGiochiProvider api={api}><RouterProvider router={router} /></ApiGiochiProvider></ApiItinerarioProvider>)
  return api
}
const p = parolaDelGiorno('2027-08-16', { dataInizio: '2027-08-15', ordine: 'ny-mx' })

describe('Parola del giorno', () => {
  it('mostra la parola di oggi con pronuncia e significato; "L\'ho usata!" la segna', async () => {
    const api = monta()
    const card = await screen.findByRole('region', { name: 'Parola di oggi' })
    expect(within(card).getByRole('heading', { name: p.parola })).toBeInTheDocument()
    expect(card).toHaveTextContent(p.pronuncia)
    expect(card).toHaveTextContent('Slang di New York')
    await userEvent.click(within(card).getByRole('button', { name: "L'ho usata!" }))
    expect(api.hoUsato).toHaveBeenCalledWith(p.id)
  })

  it('conferma le parole usate dagli altri; le proprie aspettano un altro', async () => {
    const api = monta(apiGiochiFinta({ parole: [
      { partecipante: ID.Biagio, parola: 'es-chido', confermatoDa: null },
      { partecipante: ID.Aurora, parola: p.id, confermatoDa: null },
    ] }))
    const da = await screen.findByRole('region', { name: 'Da confermare' })
    await userEvent.click(within(da).getByRole('button', { name: 'Confermo: Biagio ha usato «¡Qué chido!»' }))
    expect(api.confermaParola).toHaveBeenCalledWith(ID.Biagio, 'es-chido')
    expect(within(screen.getByRole('region', { name: 'Parola di oggi' })).getByText(/aspetta che un altro confermi/)).toBeInTheDocument()
  })
})
