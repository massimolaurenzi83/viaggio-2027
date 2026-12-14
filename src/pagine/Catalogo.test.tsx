import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Catalogo from './Catalogo'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return {
  LUOGHI: TUTTI,
  luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s),
  luoghiDi: (p: string, c?: string) => TUTTI.filter((l) => l.paese === p && (!c || l.categoria === c)),
}
})

function apri(paese: string) {
  const router = createMemoryRouter([{ path: '/luoghi/:paese', element: <Catalogo /> }], { initialEntries: [`/luoghi/${paese}`] })
  render(<RouterProvider router={router} />)
}

describe('Catalogo', () => {
  it('New York: gruppi "Da vedere" e "Da mangiare" con le carte', () => {
    apri('ny')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New York')
    expect(screen.getByRole('heading', { name: 'Da vedere' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Da mangiare' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Empire State Building/ })).toHaveAttribute('href', '/luogo/empire-state-building')
    expect(screen.getByRole('link', { name: /Pizza newyorkese/ })).toBeInTheDocument()
    expect(screen.queryByText('Cenote Suytun')).not.toBeInTheDocument()
  })

  it('Messico: titoli delle sezioni presenti, etichette sulle carte', () => {
    apri('mx')
    expect(screen.getByRole('heading', { name: 'Entroterra fino a Chichén Itzá' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Riviera Maya' })).not.toBeInTheDocument()
    expect(screen.getByText('In stagione ad agosto')).toBeInTheDocument()
  })

  it('si passa da un paese all\'altro', () => {
    apri('ny')
    expect(screen.getByRole('link', { name: 'Messico' })).toHaveAttribute('href', '/luoghi/mx')
  })
})
