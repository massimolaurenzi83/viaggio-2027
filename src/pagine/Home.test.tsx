import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import Home from './Home'

it('mostra il titolo del viaggio', () => {
  render(<Home nome="Ciccio" />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/NYC/i)
  expect(screen.getByText('Ciao Ciccio')).toBeInTheDocument()
})
