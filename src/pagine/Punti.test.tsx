import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { apiGiochiFinta } from '../test/apiGiochiFinta'
import Punti from './Punti'

vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante: { id: 'id-ciccio' } }) }))

describe('Punti', () => {
  it('classifica in ordine con il dettaglio e la prima linea di bingo', async () => {
    const router = createMemoryRouter([{ path: '/', element: <Punti /> }])
    render(<ApiGiochiProvider api={apiGiochiFinta()}><RouterProvider router={router} /></ApiGiochiProvider>)
    const righe = within(await screen.findByRole('list', { name: 'Classifica dei giochi' })).getAllByRole('listitem')
    expect(righe.map((r) => r.textContent?.match(/Aurora|Ciccio|Biagio/)?.[0])).toEqual(['Aurora', 'Ciccio', 'Biagio'])
    expect(righe[0]).toHaveTextContent('102')
    expect(righe[0]).toHaveTextContent('prima linea di bingo')
    expect(within(righe[0]).getByLabelText('primo')).toBeInTheDocument()
    expect(righe[2]).not.toHaveTextContent('timbri')
  })

  it('senza rete lo dice', async () => {
    const router = createMemoryRouter([{ path: '/', element: <Punti /> }])
    render(<ApiGiochiProvider api={apiGiochiFinta({}, { stato: vi.fn(async () => { throw new Error('x') }) })}><RouterProvider router={router} /></ApiGiochiProvider>)
    expect(await screen.findByRole('alert')).toHaveTextContent(/rete/)
  })
})
