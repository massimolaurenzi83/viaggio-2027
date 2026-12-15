import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Consiglio from './Consiglio'

const apri = (id: string) => render(<RouterProvider router={createMemoryRouter([{ path: '/consiglio/:id', element: <Consiglio /> }], { initialEntries: ['/consiglio/' + id] })} />)

describe('Il consiglio della settimana', () => {
  it('film: titolo, perché c\'entra col viaggio e dove vederlo', () => {
    apri('film-ragazzi-02')
    expect(screen.getByRole('heading', { name: 'Coco' })).toBeInTheDocument()
    expect(screen.getByText(/Día de Muertos/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Dove vederlo/ })).toHaveAttribute('href', 'https://www.justwatch.com/it/cerca?q=Coco')
    expect(screen.getByRole('link', { name: /Home/ })).toHaveAttribute('href', '/')
  })

  it('musica: artista e link a Spotify', () => {
    apri('musica-01')
    expect(screen.getByRole('heading', { name: 'Empire State of Mind' })).toBeInTheDocument()
    expect(screen.getByText('Jay-Z e Alicia Keys')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ascolta su Spotify/ }).getAttribute('href')).toMatch(/^https:\/\/open\.spotify\.com\/search\//)
  })

  it('consiglio sconosciuto: messaggio e ritorno alla Home', () => {
    apri('boh')
    expect(screen.getByText(/Consiglio non trovato/)).toBeInTheDocument()
  })
})
