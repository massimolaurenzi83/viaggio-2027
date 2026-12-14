import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import Installa from './Installa'

const ambiente = vi.fn()
vi.mock('../lib/ambiente', () => ({ ambienteCorrente: () => ambiente() }))

function Dove() { return <div data-testid="dove">{useLocation().pathname}</div> }
function apri() {
  const router = createMemoryRouter([
    { path: '/installa', element: <Installa /> },
    { path: '*', element: <Dove /> },
  ], { initialEntries: [{ pathname: '/installa', state: { codice: 'K7M2QX9P' } }] })
  render(<RouterProvider router={router} />)
}

describe('Installa', () => {
  it('in Safari mostra i passaggi e il codice', () => {
    ambiente.mockReturnValue({ os: 'ios', installata: false, browserInterno: false })
    apri()
    expect(screen.getByText('K7M2-QX9P')).toBeInTheDocument()
  })
  it("nell'app già installata (avviata su questa pagina) va all'avvio", () => {
    ambiente.mockReturnValue({ os: 'ios', installata: true, browserInterno: false })
    apri()
    expect(screen.getByTestId('dove')).toHaveTextContent('/')
  })
})
