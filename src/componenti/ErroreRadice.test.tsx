import { it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ErroreRadice from './ErroreRadice'

function Rotto(): never { throw new Error('supabaseUrl is required') }

it("un errore durante il disegno mostra un messaggio invece della pagina bianca", () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  render(<ErroreRadice><Rotto /></ErroreRadice>)
  expect(screen.getByText(/Qualcosa non va/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Ricarica/ })).toBeInTheDocument()
})
