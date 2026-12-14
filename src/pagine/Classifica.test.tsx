import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Classifica from './Classifica'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta, STATO_APERTO } from '../test/apiFinta'
import type { RigaClassifica } from '../lib/voti'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

const RIGHE: RigaClassifica[] = [
  { slug: 'pizza', categoria: 'cibo', punteggio: 11, imperdibili: 1, votanti: 2, jolly: [], voti: [{ nome: 'Biagio', valore: 5 }, { nome: 'Ciccio', valore: 6 }] },
  { slug: 'empire-state-building', categoria: 'luogo', punteggio: 9, imperdibili: 0, votanti: 2, jolly: ['Aurora'], voti: [{ nome: 'Biagio', valore: 4 }, { nome: 'Ciccio', valore: 5 }] },
]

function apri(api = apiFinta({ classifica: vi.fn(async () => RIGHE) })) {
  const router = createMemoryRouter([{ path: '/classifica/:paese', element: <Classifica /> }], { initialEntries: ['/classifica/ny'] })
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('Classifica', () => {
  it('divide "Da vedere" e "Da mangiare" mantenendo l\'ordine del server, con punti e voti', async () => {
    apri()
    const vedere = await screen.findByRole('region', { name: 'Da vedere' })
    expect(within(vedere).getByText('Empire State Building')).toBeInTheDocument()
    expect(within(vedere).getByText('9 punti')).toBeInTheDocument()
    expect(within(vedere).getByText('Jolly di Aurora')).toBeInTheDocument()
    const mangiare = screen.getByRole('region', { name: 'Da mangiare' })
    expect(within(mangiare).getByText('Pizza newyorkese')).toBeInTheDocument()
    expect(within(mangiare).getByText('1 imperdibile')).toBeInTheDocument()
    expect(within(mangiare).getByRole('img', { name: 'Ciccio: Imperdibile' })).toBeInTheDocument()
  })

  it('con voto segreto e paese incompleto mostra chi manca', async () => {
    apri(apiFinta({ stato: vi.fn(async () => ({ ...STATO_APERTO, votoSegreto: true, sbloccata: { ny: false, mx: false } })) }))
    expect(await screen.findByText(/Classifica bloccata/)).toBeInTheDocument()
    expect(screen.getByText(/Biagio \(1\/2\)/)).toBeInTheDocument()
    expect(screen.queryByText(/Ciccio \(/)).not.toBeInTheDocument()
  })

  it('senza voti ancora: invito a votare', async () => {
    apri(apiFinta({ classifica: vi.fn(async () => RIGHE.map((r) => ({ ...r, punteggio: 0, votanti: 0, voti: [], jolly: [], imperdibili: 0 }))) }))
    expect(await screen.findByText(/Ancora nessun voto/)).toBeInTheDocument()
  })
})
