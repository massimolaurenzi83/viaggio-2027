import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import Accedi from './Accedi'
import { ErroreCodice } from '../lib/sessione'
import { ErroreImprontaAnnullata, ErroreImprontaSconosciuta } from '../lib/impronta'

const accedi = vi.fn()
const accediImpronta = vi.fn()
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ accedi, accediImpronta, stato: 'ospite', partecipante: null, riprova: vi.fn() }) }))
const disponibile = vi.fn(async () => true)
vi.mock('../lib/impronta', async (orig) => ({ ...(await orig<typeof import('../lib/impronta')>()), improntaDisponibile: () => disponibile() }))

function Dove() { return <div data-testid="dove">{useLocation().pathname}</div> }

function apri() {
  const router = createMemoryRouter([
    { path: '/accedi', element: <Accedi /> },
    { path: '*', element: <Dove /> },
  ], { initialEntries: ['/accedi'] })
  render(<RouterProvider router={router} />)
}

describe('Accedi', () => {
  beforeEach(() => { accedi.mockReset(); accediImpronta.mockReset(); disponibile.mockResolvedValue(true) })

  it('invia il codice digitato e porta alla home', async () => {
    accedi.mockResolvedValue(undefined)
    apri()
    await userEvent.type(screen.getByLabelText(/codice/i), 'k7m2 qx9p')
    await userEvent.click(screen.getByRole('button', { name: 'Entra' }))
    expect(accedi).toHaveBeenCalledWith('k7m2 qx9p')
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/'))
  })

  it('con codice sbagliato resta sulla pagina e mostra l\'errore', async () => {
    accedi.mockRejectedValue(new ErroreCodice('x'))
    apri()
    await userEvent.type(screen.getByLabelText(/codice/i), 'AAAABBBB')
    await userEvent.click(screen.getByRole('button', { name: 'Entra' }))
    expect(await screen.findByText(/controlla di averlo scritto bene/)).toBeInTheDocument()
  })

  it('rassicura chi ha cancellato i dati del browser', () => {
    apri()
    expect(screen.getByText(/i tuoi voti sono salvi/)).toBeInTheDocument()
  })

  it('con l\'impronta si entra con un tocco e si va alla home', async () => {
    accediImpronta.mockResolvedValue(undefined)
    apri()
    await userEvent.click(await screen.findByRole('button', { name: /Entra con l'impronta/ }))
    expect(accediImpronta).toHaveBeenCalled()
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/'))
  })

  it('impronta non riconosciuta: spiega di usare il link', async () => {
    accediImpronta.mockRejectedValue(new ErroreImprontaSconosciuta('x'))
    apri()
    await userEvent.click(await screen.findByRole('button', { name: /Entra con l'impronta/ }))
    expect(await screen.findByText(/non è attiva per questo viaggio/)).toBeInTheDocument()
  })

  it('impronta annullata: nessun errore', async () => {
    accediImpronta.mockRejectedValue(new ErroreImprontaAnnullata('x'))
    apri()
    await userEvent.click(await screen.findByRole('button', { name: /Entra con l'impronta/ }))
    await waitFor(() => expect(accediImpronta).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('senza impronta sul telefono il tasto non c\'è', async () => {
    disponibile.mockResolvedValue(false)
    apri()
    await waitFor(() => expect(disponibile).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: /impronta/ })).not.toBeInTheDocument()
  })
})
