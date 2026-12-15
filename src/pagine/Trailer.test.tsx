import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Trailer from './Trailer'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta } from '../test/apiFinta'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p) }
})
const musica = vi.hoisted(() => ({ avvia: vi.fn(), sposta: vi.fn(), ferma: vi.fn() }))
vi.mock('../riepilogo/musica', async (orig) => ({ ...(await orig<typeof import('../riepilogo/musica')>()), avviaBrani: musica.avvia }))
class ContestoAudioFinto { destination = 'casse'; resume = vi.fn(async () => {}); close = vi.fn(async () => {}) }

const aggiorna = vi.fn()
let partecipante = { id: 'a', nome: 'Aurora', colore: '#FF7A3D', isAdmin: false, avatar: null as string | null, preferenze: {}, trailerVisto: false }
vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante, aggiorna }) }))

function apri(api = apiFinta()) {
  const router = createMemoryRouter(
    [{ path: '/trailer', element: <Trailer /> }, { path: '/chi-sei', element: <p>chi sei</p> }, { path: '/', element: <p>home</p> }],
    { initialEntries: ['/trailer'] },
  )
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('Trailer', () => {
  beforeEach(() => {
    localStorage.clear(); sessionStorage.clear(); aggiorna.mockReset()
    vi.stubGlobal('AudioContext', ContestoAudioFinto)
    musica.avvia.mockReset(); musica.sposta.mockReset(); musica.ferma.mockReset()
    musica.avvia.mockResolvedValue({ sposta: musica.sposta, ferma: musica.ferma })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('musica: parte al primo tocco (New York, poi il Messico con le cartoline messicane) e il tasto la toglie', async () => {
    apri()
    expect(musica.avvia).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Scena successiva' }))
    await waitFor(() => expect(musica.avvia).toHaveBeenCalledTimes(1))
    const [, ordine, cambio, totale, , uscita] = musica.avvia.mock.calls[0]
    expect(ordine).toBe('ny-mx')
    expect(cambio).toBeGreaterThan(20000)
    expect(totale).toBeGreaterThan(cambio)
    expect(uscita).toBe('casse')
    await waitFor(() => expect(musica.sposta).toHaveBeenCalledWith(5000))
    fireEvent.click(await screen.findByRole('button', { name: 'Togli la musica' }))
    expect(musica.ferma).toHaveBeenCalled()
    expect(localStorage.getItem('viaggio-2027:musica')).toBe('no')
  })


  it('parte dalla prima scena e con un tocco va avanti', async () => {
    apri()
    expect(screen.getByText('Estate 2027')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Scena successiva' }))
    expect(await screen.findByText(/5 viaggiatori/)).toBeInTheDocument()
  })

  it('"Salta" senza spunta: il trailer tornerà alla prossima apertura (segna solo questa) e porta a "Chi sei" se manca l\'avatar', async () => {
    const api = apri()
    expect(screen.getByRole('checkbox', { name: /Non mostrarlo più all'apertura/ })).not.toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: /Salta/ }))
    await waitFor(() => expect(screen.getByText('chi sei')).toBeInTheDocument())
    expect(api.salvaProfilo).not.toHaveBeenCalled()
    expect(sessionStorage.getItem('viaggio-2027:trailer-aperto')).toBe('1')
  })

  it('con la spunta "Non mostrarlo più" non riparte più all\'apertura', async () => {
    const api = apri()
    fireEvent.click(screen.getByRole('checkbox', { name: /Non mostrarlo più all'apertura/ }))
    fireEvent.click(screen.getByRole('button', { name: /Salta/ }))
    await waitFor(() => expect(api.salvaProfilo).toHaveBeenCalledWith(expect.objectContaining({ trailerVisto: true })))
    expect(aggiorna).toHaveBeenCalledWith({ trailerVisto: true })
  })

  it('chi l\'aveva disattivato e lo rivede dalla Home trova la spunta: togliendola torna a ogni apertura', async () => {
    partecipante = { ...partecipante, avatar: 'sun', trailerVisto: true }
    const api = apri()
    const spunta = screen.getByRole('checkbox', { name: /Non mostrarlo più all'apertura/ })
    expect(spunta).toBeChecked()
    fireEvent.click(spunta)
    fireEvent.click(screen.getByRole('button', { name: /Salta/ }))
    await waitFor(() => expect(api.salvaProfilo).toHaveBeenCalledWith(expect.objectContaining({ trailerVisto: false })))
    partecipante = { ...partecipante, avatar: null, trailerVisto: false }
  })

  it('chi ha già l\'avatar torna alla Home', async () => {
    partecipante = { ...partecipante, avatar: 'sun', trailerVisto: true }
    apri()
    fireEvent.click(screen.getByRole('button', { name: /Salta/ }))
    await waitFor(() => expect(screen.getByText('home')).toBeInTheDocument())
  })
})
