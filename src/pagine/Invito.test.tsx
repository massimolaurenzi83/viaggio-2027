import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import Invito from './Invito'
import { ErroreCodice, ErroreServer, ErroreTroppiTentativi } from '../lib/sessione'

const accedi = vi.fn()
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ accedi, stato: 'ospite', partecipante: null, riprova: vi.fn() }) }))
const ambiente = vi.fn()
vi.mock('../lib/ambiente', () => ({ ambienteCorrente: () => ambiente() }))

function Dove() {
  const l = useLocation()
  return <div data-testid="dove">{l.pathname}|{(l.state as { codice?: string } | null)?.codice ?? ''}</div>
}

function apri(codice = 'K7M2QX9P') {
  const router = createMemoryRouter([
    { path: '/invito/:codice', element: <Invito /> },
    { path: '*', element: <Dove /> },
  ], { initialEntries: [`/invito/${codice}`] })
  render(<RouterProvider router={router} />)
}

describe('Invito', () => {
  beforeEach(() => { accedi.mockReset(); ambiente.mockReset() })

  it('codice valido su Android non installata porta a /installa', async () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    accedi.mockResolvedValue(undefined)
    apri()
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/installa|K7M2QX9P'))
    expect(accedi).toHaveBeenCalledWith('K7M2QX9P')
  })

  it("codice valido nell'app già installata porta alla home", async () => {
    ambiente.mockReturnValue({ os: 'android', installata: true, browserInterno: false })
    accedi.mockResolvedValue(undefined)
    apri()
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/|'))
  })

  it('codice valido su computer porta alla home', async () => {
    ambiente.mockReturnValue({ os: 'altro', installata: false, browserInterno: false })
    accedi.mockResolvedValue(undefined)
    apri()
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/|'))
  })

  it('codice valido su iPhone non installata porta a /installa con il codice', async () => {
    ambiente.mockReturnValue({ os: 'ios', installata: false, browserInterno: false })
    accedi.mockResolvedValue(undefined)
    apri()
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/installa|K7M2QX9P'))
  })

  it('nel browser interno di WhatsApp chiede di aprire Safari o Chrome e non accede', async () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: true })
    apri()
    expect(await screen.findByText(/Apri questo link in Chrome/)).toBeInTheDocument()
    expect(screen.getByText('K7M2-QX9P')).toBeInTheDocument()
    expect(accedi).not.toHaveBeenCalled()
  })

  it("nel browser interno su iPhone chiede Safari, l'unico che installa l'app", async () => {
    ambiente.mockReturnValue({ os: 'ios', installata: false, browserInterno: true })
    apri()
    expect(await screen.findByText(/Apri questo link in Safari/)).toBeInTheDocument()
  })

  it('ErroreCodice mostra che il link non è valido', async () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    accedi.mockRejectedValue(new ErroreCodice('x'))
    apri()
    expect(await screen.findByText(/non è valido/)).toBeInTheDocument()
  })

  it('ErroreTroppiTentativi chiede di riprovare tra un\'ora', async () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    accedi.mockRejectedValue(new ErroreTroppiTentativi('x'))
    apri()
    expect(await screen.findByText(/riprova tra un'ora/)).toBeInTheDocument()
  })

  it('ErroreServer mostra il messaggio e Riprova ritenta', async () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    accedi.mockRejectedValueOnce(new ErroreServer('x')).mockResolvedValueOnce(undefined)
    apri()
    expect(await screen.findByText(/Il server non risponde/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Riprova/ }))
    await waitFor(() => expect(screen.getByTestId('dove')).toHaveTextContent('/installa|K7M2QX9P'))
    expect(accedi).toHaveBeenCalledTimes(2)
  })
})
