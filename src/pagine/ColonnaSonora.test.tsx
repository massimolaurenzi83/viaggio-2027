import { describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import { apiItinerarioFinta, IMPOSTAZIONI } from '../test/apiItinerarioFinta'
import ColonnaSonora from './ColonnaSonora'

const sessione = vi.hoisted(() => ({ partecipante: { id: 'id-aurora', nome: 'Aurora', isAdmin: false } }))
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => sessione }))

const VOCE_MX = { id: 'v9', paese: 'mx' as const, giorno: 2, momento: 'mattina' as const, slug: 'chichen-itza', ordine: 0, motivo: '', aggiornatoDa: null }
function monta(api = apiGiochiFinta()) {
  const router = createMemoryRouter([{ path: '/c/:paese', element: <ColonnaSonora /> }], { initialEntries: ['/c/mx'] })
  render(
    <ApiItinerarioProvider api={apiItinerarioFinta({ voci: vi.fn(async () => [VOCE_MX]), impostazioni: vi.fn(async () => IMPOSTAZIONI) })}>
      <ApiGiochiProvider api={api}><RouterProvider router={router} /></ApiGiochiProvider>
    </ApiItinerarioProvider>,
  )
  return api
}

describe('Colonna sonora', () => {
  it('per ogni giorno: brani dei luoghi con il perché e il link a Spotify, playlist del giorno', async () => {
    monta(apiGiochiFinta({ playlist: [{ paese: 'mx', giorno: 2, link: 'https://open.spotify.com/playlist/abc' }] }))
    const g2 = await screen.findByRole('region', { name: /^Giorno 2 ·/ })
    expect(within(g2).getByText('Bésame Mucho')).toBeInTheDocument()
    expect(within(g2).getByRole('link', { name: 'Apri su Spotify: Bésame Mucho' }))
      .toHaveAttribute('href', 'https://open.spotify.com/search/B%C3%A9same%20Mucho%20Consuelo%20Vel%C3%A1zquez')
    expect(within(g2).getByRole('link', { name: 'Ascolta la playlist del giorno' })).toHaveAttribute('href', 'https://open.spotify.com/playlist/abc')
  })

  it('si propone un brano per un giorno; si toglie solo il proprio', async () => {
    const api = monta(apiGiochiFinta({ brani: [
      { id: 'b1', partecipante: ID.Biagio, paese: 'mx', giorno: 2, titolo: 'La Bamba', artista: 'Ritchie Valens', perche: '' },
      { id: 'b2', partecipante: ID.Aurora, paese: 'mx', giorno: 2, titolo: 'Despacito', artista: 'Luis Fonsi', perche: 'per ballare' },
    ] }))
    const g2 = await screen.findByRole('region', { name: /^Giorno 2 ·/ })
    expect(within(g2).getByText(/proposta da Biagio/)).toBeInTheDocument()
    expect(within(g2).queryByRole('button', { name: 'Togli La Bamba' })).toBeNull()
    await userEvent.click(within(g2).getByRole('button', { name: 'Togli Despacito' }))
    expect(api.togliBrano).toHaveBeenCalledWith('b2')
    await userEvent.click(within(g2).getByRole('button', { name: 'Proponi un brano' }))
    await userEvent.type(within(g2).getByLabelText('Titolo'), 'Cielito Lindo')
    await userEvent.type(within(g2).getByLabelText('Artista'), 'Pedro Infante')
    await userEvent.click(within(g2).getByRole('button', { name: 'Aggiungi' }))
    expect(api.proponiBrano).toHaveBeenCalledWith({ paese: 'mx', giorno: 2, titolo: 'Cielito Lindo', artista: 'Pedro Infante', perche: '' })
  })

  it('l\'admin incolla il link della playlist; gli altri no', async () => {
    sessione.partecipante.isAdmin = true
    try {
      const api = monta()
      const g1 = await screen.findByRole('region', { name: /^Giorno 1 ·/ })
      await userEvent.type(within(g1).getByLabelText('Link della playlist Spotify del giorno 1'), 'https://open.spotify.com/playlist/xyz')
      await userEvent.click(within(g1).getByRole('button', { name: 'Salva il link' }))
      expect(api.impostaPlaylist).toHaveBeenCalledWith('mx', 1, 'https://open.spotify.com/playlist/xyz')
    } finally { sessione.partecipante.isAdmin = false }
    cleanup()
    monta()
    await screen.findByRole('region', { name: /^Giorno 1 ·/ })
    expect(screen.queryByLabelText(/Link della playlist/)).toBeNull()
  })
})
