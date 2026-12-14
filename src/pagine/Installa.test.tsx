import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import Installa from './Installa'

const ambiente = vi.fn()
vi.mock('../lib/ambiente', () => ({ ambienteCorrente: () => ambiente() }))
const installazione = { disponibile: false, installa: vi.fn() }
vi.mock('../lib/installazione', () => ({ useInstallazione: () => installazione }))

function Dove() { return <div data-testid="dove">{useLocation().pathname}</div> }
function apri() {
  const router = createMemoryRouter([
    { path: '/installa', element: <Installa /> },
    { path: '*', element: <Dove /> },
  ], { initialEntries: [{ pathname: '/installa', state: { codice: 'K7M2QX9P' } }] })
  render(<RouterProvider router={router} />)
}

describe('Installa', () => {
  beforeEach(() => { installazione.disponibile = false; installazione.installa.mockReset() })

  it('in Safari mostra i passaggi e il codice', () => {
    ambiente.mockReturnValue({ os: 'ios', installata: false, browserInterno: false })
    apri()
    expect(screen.getByText('K7M2-QX9P')).toBeInTheDocument()
  })

  it('in Safari ricorda di lasciare attivo "Apri come app web"', () => {
    ambiente.mockReturnValue({ os: 'ios', installata: false, browserInterno: false, altroBrowserIos: false })
    apri()
    expect(screen.getByText(/Apri come app web/)).toBeInTheDocument()
  })

  it('in Chrome su iPhone chiede di aprire il link in Safari', () => {
    ambiente.mockReturnValue({ os: 'ios', installata: false, browserInterno: false, altroBrowserIos: true })
    apri()
    expect(screen.getByText(/solo da Safari/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copia link/ })).toBeInTheDocument()
    expect(screen.queryByText(/Tocca Condividi/)).not.toBeInTheDocument()
  })

  it("nell'app già installata (avviata su questa pagina) va all'avvio", () => {
    ambiente.mockReturnValue({ os: 'ios', installata: true, browserInterno: false })
    apri()
    expect(screen.getByTestId('dove')).toHaveTextContent('/')
  })

  it('su computer non propone l\'installazione e va all\'avvio', () => {
    ambiente.mockReturnValue({ os: 'altro', installata: false, browserInterno: false })
    apri()
    expect(screen.getByTestId('dove')).toHaveTextContent('/')
  })

  it('su Android con la proposta del browser il pulsante Installa la apre', async () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    installazione.disponibile = true
    installazione.installa.mockResolvedValue('accettata')
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Installa l'app/ }))
    expect(installazione.installa).toHaveBeenCalledOnce()
    expect(await screen.findByText(/App installata/)).toBeInTheDocument()
  })

  it('su Android senza la proposta del browser spiega come farlo dal menu', () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    apri()
    expect(screen.queryByRole('button', { name: /Installa l'app/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Aggiungi a schermata Home/)).toBeInTheDocument()
  })

  it('Più tardi porta all\'app', async () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    apri()
    await userEvent.click(screen.getByRole('link', { name: /Più tardi/ }))
    expect(screen.getByTestId('dove')).toHaveTextContent('/')
  })
})
