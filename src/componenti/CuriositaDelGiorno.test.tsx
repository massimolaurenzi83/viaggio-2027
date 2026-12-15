import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import CuriositaDelGiorno, { curiositaDelGiorno } from './CuriositaDelGiorno'

describe('Curiosità del giorno', () => {
  it('sempre la stessa per una data, diversa il giorno dopo', () => {
    expect(curiositaDelGiorno('2027-03-01').slug).toBe(curiositaDelGiorno('2027-03-01').slug)
    expect(curiositaDelGiorno('2027-03-01').slug).not.toBe(curiositaDelGiorno('2027-03-02').slug)
  })

  it('mostra la curiosità e apre la scheda del luogo', () => {
    const c = curiositaDelGiorno('2027-03-01')
    const router = createMemoryRouter([{ path: '/', element: <CuriositaDelGiorno oggi="2027-03-01" /> }])
    render(<RouterProvider router={router} />)
    const link = screen.getByRole('link', { name: new RegExp(c.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })
    expect(link).toHaveAttribute('href', `/luogo/${c.slug}`)
    expect(link).toHaveTextContent(c.testo.slice(0, 20))
  })
})
