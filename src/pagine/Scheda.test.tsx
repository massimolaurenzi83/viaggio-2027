import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Scheda from './Scheda'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return {
  LUOGHI: TUTTI,
  luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s),
  luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p),
}
})

function apri(slug: string) {
  const router = createMemoryRouter([{ path: '/luogo/:slug', element: <Scheda /> }], { initialEntries: [`/luogo/${slug}`] })
  render(<RouterProvider router={router} />)
}

describe('Scheda', () => {
  it('mostra contenuti, Aurora, crediti, mappa, biglietti, ora locale e video', () => {
    apri('empire-state-building')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Empire State Building')
    expect(screen.getByRole('heading', { name: 'Il lato di Aurora' })).toBeInTheDocument()
    expect(screen.getByText('King Kong ci è salito senza biglietto.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Anna Bianchi · CC BY-SA 4.0/ })).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Esb.jpg')
    expect(screen.getByRole('link', { name: /Apri in Google Maps/ }).getAttribute('href')).toContain('query=Empire%20State%20Building')
    expect(screen.getByRole('link', { name: /Biglietti/ })).toHaveAttribute('href', 'https://www.esbnyc.com')
    expect(screen.getByText(/rispetto all'Italia/)).toBeInTheDocument()
    expect(screen.getByTitle('Empire State in 4K').getAttribute('src')).toContain('youtube-nocookie.com/embed/abcdefghijk')
    expect(screen.getByText(/Dati indicativi, da verificare per agosto 2027/)).toBeInTheDocument()
  })

  it('con una foto e senza video non mostra la sezione video', () => {
    apri('pizza')
    expect(screen.queryByRole('heading', { name: 'Video' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Mario Rossi · CC BY 2.0/ })).toBeInTheDocument()
  })

  it('il ritorno porta al catalogo del paese', () => {
    apri('cenote-suytun')
    expect(screen.getByRole('link', { name: /Torna ai luoghi/ })).toHaveAttribute('href', '/luoghi/mx')
  })

  it('slug sconosciuto: "Luogo non trovato" con ritorno al catalogo', () => {
    apri('non-esiste')
    expect(screen.getByText('Luogo non trovato')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Torna ai luoghi/ })).toHaveAttribute('href', '/luoghi/ny')
  })
})
