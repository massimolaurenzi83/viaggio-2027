import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import TastoIndietro from './TastoIndietro'

describe('TastoIndietro', () => {
  it('è un pulsante fisso in alto, sotto la barra dell\'iPhone, che resta visibile scorrendo', () => {
    render(<MemoryRouter><TastoIndietro to="/">Home</TastoIndietro></MemoryRouter>)
    const link = screen.getByRole('link', { name: 'Home' })
    expect(link).toHaveAttribute('href', '/')
    const barra = link.closest('[data-barra-indietro]')!
    expect(barra.className).toMatch(/\bfixed\b/)
    expect(barra.className).toContain('safe-area-inset-top')
  })
})
