import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Vota from './Vota'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta, STATO_APERTO } from '../test/apiFinta'
import type { Valore } from '../lib/voti'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

function apri(api = apiFinta(), paese = 'ny') {
  const router = createMemoryRouter(
    [
      { path: '/vota/:paese', element: <Vota /> },
      { path: '/luogo/:slug', element: <p>scheda</p> },
      { path: '/classifica/:paese', element: <p>classifica</p> },
    ],
    { initialEntries: [`/vota/${paese}`] },
  )
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('Vota', () => {
  it('un luogo disattivato dall\'admin non è nel mazzo né nel contatore', async () => {
    apri(apiFinta({ disattivati: vi.fn(async () => new Set(['empire-state-building'])) }))
    expect(await screen.findByText('0 / 1')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Empire State Building' })).toBeNull()
  })

  it('mostra la prima carta, il contatore e chi sta votando', async () => {
    apri()
    expect(await screen.findByRole('heading', { name: 'Empire State Building' })).toBeInTheDocument()
    expect(screen.getByText('0 / 2')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Biagio' })).toBeInTheDocument()
  })

  it('"Mi piace" apre le stelle; la stella scelta diventa il voto, poi intermezzo e cibo', async () => {
    const api = apri()
    fireEvent.click(await screen.findByRole('button', { name: 'Mi piace' }))
    fireEvent.click(screen.getByRole('button', { name: '4 stelle' }))
    await waitFor(() => expect(api.vota).toHaveBeenCalledWith('empire-state-building', 4))
    fireEvent.click(await screen.findByRole('button', { name: /Continua/ }))
    expect(await screen.findByRole('heading', { name: 'Pizza newyorkese' })).toBeInTheDocument()
  })

  it('"Imperdibile" vale 6 e "Salto" 0; finito il mazzo compare la schermata di fine', async () => {
    const api = apri()
    fireEvent.click(await screen.findByRole('button', { name: 'Imperdibile' }))
    await waitFor(() => expect(api.vota).toHaveBeenCalledWith('empire-state-building', 6))
    fireEvent.click(await screen.findByRole('button', { name: /Continua/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Salto' }))
    await waitFor(() => expect(api.vota).toHaveBeenCalledWith('pizza', 0))
    expect(await screen.findByText(/Hai finito New York/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Vota il Messico/ })).toHaveAttribute('href', '/vota/mx')
  })

  it('un doppio tocco veloce registra un solo voto', async () => {
    let fine: () => void = () => {}
    const api = apri(apiFinta({ vota: vi.fn(() => new Promise<void>((ok) => { fine = ok })) }))
    const salto = await screen.findByRole('button', { name: 'Salto' })
    fireEvent.click(salto)
    fireEvent.click(salto)
    fine()
    await waitFor(() => expect(api.vota).toHaveBeenCalledTimes(1))
  })

  it('riprende dalla prima carta non ancora votata', async () => {
    apri(apiFinta({ mieiVoti: vi.fn(async () => new Map<string, Valore>([['empire-state-building', 3]])) }))
    expect(await screen.findByRole('heading', { name: 'Pizza newyorkese' })).toBeInTheDocument()
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
  })

  it('a votazione chiusa i pulsanti sono disattivati', async () => {
    apri(apiFinta({ stato: vi.fn(async () => ({ ...STATO_APERTO, votazioneAperta: false })) }))
    expect(await screen.findByText(/La votazione è chiusa/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salto' })).toBeDisabled()
  })

  it('se la rete manca la carta resta e compare un messaggio', async () => {
    apri(apiFinta({ vota: vi.fn(async () => { throw new Error('rete') }) }))
    fireEvent.click(await screen.findByRole('button', { name: 'Salto' }))
    expect(await screen.findByText(/Voto non registrato/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Empire State Building' })).toBeInTheDocument()
  })

  it('"Indietro" riporta la carta precedente per cambiare voto', async () => {
    apri(apiFinta({ mieiVoti: vi.fn(async () => new Map<string, Valore>([['empire-state-building', 3]])) }))
    await screen.findByRole('heading', { name: 'Pizza newyorkese' })
    fireEvent.click(screen.getByRole('button', { name: /Indietro/ }))
    expect(await screen.findByRole('heading', { name: 'Empire State Building' })).toBeInTheDocument()
    expect(screen.getByText(/Il tuo voto: 3 stelle/)).toBeInTheDocument()
  })
})
