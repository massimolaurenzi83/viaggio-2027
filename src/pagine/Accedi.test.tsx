import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import Accedi from './Accedi'
import { ErroreCodice } from '../lib/sessione'

const accedi = vi.fn()
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ accedi, stato: 'ospite', partecipante: null, riprova: vi.fn() }) }))

function Dove() { return <div data-testid="dove">{useLocation().pathname}</div> }

function apri() {
  const router = createMemoryRouter([
    { path: '/accedi', element: <Accedi /> },
    { path: '*', element: <Dove /> },
  ], { initialEntries: ['/accedi'] })
  render(<RouterProvider router={router} />)
}

describe('Accedi', () => {
  beforeEach(() => { accedi.mockReset() })

  it('invia il codice digitato e porta alla home', async () => {
    accedi.mockResolvedValue(undefined)
    apri()
    await userEvent.type(screen.getByLabelText(/codice/i), 'k7m2 qx9p')
    await userEvent.click(screen.getByRole('button', { name: /Entra/ }))
    expect(accedi).toHaveBeenCalledWith('k7m2 qx9p')
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/'))
  })

  it('con codice sbagliato resta sulla pagina e mostra l\'errore', async () => {
    accedi.mockRejectedValue(new ErroreCodice('x'))
    apri()
    await userEvent.type(screen.getByLabelText(/codice/i), 'AAAABBBB')
    await userEvent.click(screen.getByRole('button', { name: /Entra/ }))
    expect(await screen.findByText(/non è valido/)).toBeInTheDocument()
  })
})
