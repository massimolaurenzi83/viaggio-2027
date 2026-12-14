import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { luogoPerSlug } from '../contenuti/catalogo'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import TimbraPassaporto from './TimbraPassaporto'

vi.mock('../lib/SessioneContext', () => ({ usePartecipanteOpzionale: () => ({ id: 'id-aurora', nome: 'Aurora', colore: '#FF2E88' }) }))
afterEach(() => { vi.unstubAllGlobals(); Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true }) })

const luogo = luogoPerSlug('empire-state-building')!
function monta(api = apiGiochiFinta()) {
  const router = createMemoryRouter([{ path: '/', element: <TimbraPassaporto luogo={luogo} /> }, { path: '/passaporto', element: <p>passaporto</p> }])
  render(<ApiGiochiProvider api={api}><RouterProvider router={router} /></ApiGiochiProvider>)
  return api
}
const posizione = (lat: number, lng: number) => Object.defineProperty(navigator, 'geolocation', {
  value: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { latitude: lat, longitude: lng } }) }, configurable: true,
})

describe('Timbra il passaporto', () => {
  it('vicino al luogo: timbro con verifica, +10 punti', async () => {
    posizione(luogo.posizione.lat + 0.001, luogo.posizione.lng)
    const api = monta()
    await userEvent.click(await screen.findByRole('button', { name: 'Ci siamo! Timbra il passaporto' }))
    expect(api.checkIn).toHaveBeenCalledWith('empire-state-building', true)
    expect(await screen.findByText('+10 punti')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Apri il passaporto' })).toBeInTheDocument()
  })

  it('lontano o senza posizione: timbra lo stesso, ma senza verifica', async () => {
    posizione(20.68, -88.57)
    const api = monta()
    await userEvent.click(await screen.findByRole('button', { name: 'Ci siamo! Timbra il passaporto' }))
    expect(api.checkIn).toHaveBeenCalledWith('empire-state-building', false)
  })

  it('già timbrato: niente tasto, e dice chi altro c\'è stato', async () => {
    monta(apiGiochiFinta({ timbri: [
      { partecipante: ID.Aurora, slug: 'empire-state-building', vicino: true, il: '2027-08-16T14:00:00Z' },
      { partecipante: ID.Biagio, slug: 'empire-state-building', vicino: false, il: '2027-08-16T14:05:00Z' },
    ] }))
    expect(await screen.findByText('Già timbrato da Biagio')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Timbra/ })).toBeNull()
    expect(screen.getByRole('img', { name: /Empire State Building: timbrato il 16\/8/ })).toBeInTheDocument()
  })

  it('senza rete: lo dice e si può riprovare', async () => {
    monta(apiGiochiFinta({}, { checkIn: vi.fn(async () => { throw new Error('rete') }) }))
    await userEvent.click(await screen.findByRole('button', { name: 'Ci siamo! Timbra il passaporto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/serve la rete/)
    expect(screen.getByRole('button', { name: 'Ci siamo! Timbra il passaporto' })).toBeEnabled()
  })
})
