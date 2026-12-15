import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import MieiVoti from './MieiVoti'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta, STATO_APERTO } from '../test/apiFinta'
import type { Valore } from '../lib/voti'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

function apri(api = apiFinta()) {
  const router = createMemoryRouter([{ path: '/miei-voti/:paese', element: <MieiVoti /> }], { initialEntries: ['/miei-voti/ny'] })
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('I miei voti', () => {
  it('un luogo disattivato non compare nei miei voti', async () => {
    apri(apiFinta({ disattivati: vi.fn(async () => new Set(['empire-state-building'])) }))
    expect(await screen.findByText('Pizza newyorkese')).toBeInTheDocument()
    expect(screen.queryByText('Empire State Building')).toBeNull()
  })

  it('mostra il proprio voto e permette di cambiarlo', async () => {
    const api = apri(apiFinta({ mieiVoti: vi.fn(async () => new Map<string, Valore>([['empire-state-building', 3]])) }))
    const carta = await screen.findByRole('group', { name: 'Empire State Building' })
    expect(within(carta).getByRole('radio', { name: '3 stelle' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(within(carta).getByRole('radio', { name: 'Imperdibile' }))
    await waitFor(() => expect(api.vota).toHaveBeenCalledWith('empire-state-building', 6))
    expect(within(screen.getByRole('group', { name: 'Pizza newyorkese' })).getByText('Non ancora votato')).toBeInTheDocument()
  })

  it('il jolly si mette su un luogo (uno per paese)', async () => {
    const api = apri()
    const carta = await screen.findByRole('group', { name: 'Pizza newyorkese' })
    fireEvent.click(within(carta).getByRole('button', { name: /Usa il jolly/ }))
    await waitFor(() => expect(api.usaJolly).toHaveBeenCalledWith('pizza'))
  })

  it('togliere il jolly senza rete lo dice invece di non fare nulla', async () => {
    apri(apiFinta({ mieiJolly: vi.fn(async () => ({ ny: 'pizza' })), togliJolly: vi.fn(async () => { throw new Error('rete') }) }))
    const carta = await screen.findByRole('group', { name: 'Pizza newyorkese' })
    fireEvent.click(await within(carta).findByRole('button', { name: /Il tuo jolly/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Jolly non tolto/)
  })

  it('se il voto non è segreto mostra i voti degli altri', async () => {
    apri(apiFinta({
      classifica: vi.fn(async () => [{ slug: 'pizza', categoria: 'cibo', punteggio: 5, imperdibili: 0, votanti: 1, jolly: [], voti: [{ nome: 'Biagio', valore: 5 }] }]),
    }))
    const carta = await screen.findByRole('group', { name: 'Pizza newyorkese' })
    expect(await within(carta).findByText('Biagio: 5 stelle')).toBeInTheDocument()
  })

  it('con voto segreto non chiede i voti degli altri', async () => {
    const api = apri(apiFinta({ stato: vi.fn(async () => ({ ...STATO_APERTO, votoSegreto: true, sbloccata: { ny: false, mx: false } })) }))
    await screen.findByRole('group', { name: 'Pizza newyorkese' })
    expect(screen.getByText(/Voto segreto/)).toBeInTheDocument()
    expect(api.classifica).not.toHaveBeenCalled()
  })
})
