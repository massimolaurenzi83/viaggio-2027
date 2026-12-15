import { beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router'
import Protetta from './Protetta'

const sessione = vi.fn()
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => sessione() }))

function Dove() { return <div data-testid="dove">{useLocation().pathname}</div> }
function apri() {
  const router = createMemoryRouter([
    { path: '/', element: <Protetta>{(p) => <p>Ciao {p.nome}</p>}</Protetta> },
    { path: '*', element: <Dove /> },
  ], { initialEntries: ['/'] })
  render(<RouterProvider router={router} />)
}

describe('Protetta', () => {
  beforeEach(() => sessionStorage.clear())

  it('trailer non disattivato: a ogni apertura dell\'app parte il trailer, ma una volta sola per apertura', () => {
    sessione.mockReturnValue({ stato: 'pronto', partecipante: { id: 'p', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: 'sun', preferenze: {}, trailerVisto: false }, riprova: vi.fn() })
    apri()
    expect(screen.getByTestId('dove')).toHaveTextContent('/trailer')
  })

  it('trailer già visto in questa apertura: si entra nell\'app', () => {
    sessionStorage.setItem('viaggio-2027:trailer-aperto', '1')
    sessione.mockReturnValue({ stato: 'pronto', partecipante: { id: 'p', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: 'sun', preferenze: {}, trailerVisto: false }, riprova: vi.fn() })
    apri()
    expect(screen.getByText('Ciao Aurora')).toBeInTheDocument()
  })

  it('con un partecipante collegato mostra il contenuto', () => {
    sessione.mockReturnValue({ stato: 'pronto', partecipante: { id: 'p', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: 'sun', preferenze: {}, trailerVisto: true }, riprova: vi.fn() })
    apri()
    expect(screen.getByText('Ciao Aurora')).toBeInTheDocument()
  })
  it('alla prima apertura (trailer mai visto) porta al trailer', () => {
    sessione.mockReturnValue({ stato: 'pronto', partecipante: { id: 'p', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: null, preferenze: {}, trailerVisto: false }, riprova: vi.fn() })
    apri()
    expect(screen.getByTestId('dove')).toHaveTextContent('/trailer')
  })
  it('trailer visto ma senza avatar: porta a "Chi sei"', () => {
    sessione.mockReturnValue({ stato: 'pronto', partecipante: { id: 'p', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: null, preferenze: {}, trailerVisto: true }, riprova: vi.fn() })
    apri()
    expect(screen.getByTestId('dove')).toHaveTextContent('/chi-sei')
  })
  it('senza partecipante (link revocato) porta a /accedi', () => {
    sessione.mockReturnValue({ stato: 'ospite', partecipante: null, riprova: vi.fn() })
    apri()
    expect(screen.getByTestId('dove')).toHaveTextContent('/accedi')
  })
  it('con server irraggiungibile mostra il messaggio e Riprova', () => {
    sessione.mockReturnValue({ stato: 'errore', partecipante: null, riprova: vi.fn() })
    apri()
    expect(screen.getByText(/Il server non risponde/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Riprova/ })).toBeInTheDocument()
  })
})
