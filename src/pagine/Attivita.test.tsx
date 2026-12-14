import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Attivita from './Attivita'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiFinta } from '../test/apiFinta'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import { ErroreNonAnnullabile, type Attivita as Riga } from '../lib/itinerario'

const REGISTRO: Riga[] = [
  { id: 2, chi: 'b', quando: new Date().toISOString(), tipo: 'sposta', testo: 'Biagio ha spostato MoMA a lunedì sera', annullata: false },
  { id: 1, chi: 'c', quando: new Date().toISOString(), tipo: 'genera', testo: "Ciccio ha generato l'itinerario di New York", annullata: true },
]

function apri(it = apiItinerarioFinta({ attivita: vi.fn(async () => REGISTRO) })) {
  const router = createMemoryRouter([{ path: '/attivita', element: <Attivita /> }], { initialEntries: ['/attivita'] })
  render(<ApiVotiProvider api={apiFinta()}><ApiItinerarioProvider api={it}><RouterProvider router={router} /></ApiItinerarioProvider></ApiVotiProvider>)
  return it
}

describe('Attività', () => {
  it('elenca le modifiche con chi e quando; quelle già annullate non hanno il pulsante', async () => {
    apri()
    expect(await screen.findByText('Biagio ha spostato MoMA a lunedì sera')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Biagio' })).toBeInTheDocument()
    expect(screen.getAllByText(/adesso/)).toHaveLength(2)
    expect(screen.getByText(/annullata/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Annulla/ })).toHaveLength(1)
  })

  it('"Annulla" chiama il server', async () => {
    const api = apri()
    await userEvent.click(await screen.findByRole('button', { name: 'Annulla: Biagio ha spostato MoMA a lunedì sera' }))
    expect(api.annulla).toHaveBeenCalledWith(2)
  })

  it('se non è più annullabile lo spiega', async () => {
    apri(apiItinerarioFinta({ attivita: vi.fn(async () => REGISTRO), annulla: vi.fn(async () => { throw new ErroreNonAnnullabile('x') }) }))
    await userEvent.click(await screen.findByRole('button', { name: /^Annulla: Biagio/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/non si può più annullare/)
  })
})
