import { it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Crediti from './Crediti'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI }
})

it('elenca tutte le foto con autore, licenza e fonte, raggruppate per luogo', () => {
  render(<MemoryRouter><Crediti /></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Empire State Building' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Luca Verdi · CC0/ })).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Esb2.jpg')
  expect(screen.getAllByRole('listitem')).toHaveLength(4)
})
