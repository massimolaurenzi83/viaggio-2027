import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import Home from './Home'

const ambiente = vi.fn()
vi.mock('../lib/ambiente', () => ({ ambienteCorrente: () => ambiente() }))
vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p) }
})

function apri() {
  render(<MemoryRouter><Home nome="Ciccio" /></MemoryRouter>)
}

describe('Home', () => {
  it('mostra il titolo del viaggio', () => {
    ambiente.mockReturnValue({ os: 'altro', installata: false, browserInterno: false })
    apri()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/NYC/i)
    expect(screen.getByText('Ciao Ciccio')).toBeInTheDocument()
  })

  it("sul telefono, finché l'app non è installata, ricorda di salvarla", () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    apri()
    expect(screen.getByRole('link', { name: /Salva l'app sul telefono/ })).toHaveAttribute('href', '/installa')
  })

  it('porta ai luoghi di New York e del Messico e ai crediti', () => {
    ambiente.mockReturnValue({ os: 'altro', installata: false, browserInterno: false })
    apri()
    expect(screen.getByRole('link', { name: /New York/ })).toHaveAttribute('href', '/luoghi/ny')
    expect(screen.getByRole('link', { name: /Messico/ })).toHaveAttribute('href', '/luoghi/mx')
    expect(screen.getByRole('link', { name: /Crediti foto/ })).toHaveAttribute('href', '/crediti')
  })

  it("nell'app installata il promemoria non c'è", () => {
    ambiente.mockReturnValue({ os: 'ios', installata: true, browserInterno: false })
    apri()
    expect(screen.queryByRole('link', { name: /Salva l'app/ })).not.toBeInTheDocument()
  })
})
