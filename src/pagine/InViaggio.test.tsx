import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import type { Voce } from '../lib/itinerario'
import InViaggio from './InViaggio'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

const VOCI: Voce[] = [
  { id: 'v1', paese: 'ny', giorno: 2, momento: 'mattina', slug: 'empire-state-building', ordine: 0, motivo: '', aggiornatoDa: null },
  { id: 'v2', paese: 'ny', giorno: 2, momento: 'sera', slug: 'pizza', ordine: 0, motivo: '', aggiornatoDa: null },
]
const METEO = { hourly: { time: ['2027-08-16T09:00'], temperature_2m: [28.2], precipitation_probability: [20], weather_code: [0] } }

function apri(ora: string, voci = VOCI) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(METEO))))
  const router = createMemoryRouter([{ path: '/', element: <InViaggio ora={new Date(ora)} /> }, { path: '/luogo/:slug', element: <p>scheda</p> }])
  render(<ApiItinerarioProvider api={apiItinerarioFinta({ voci: vi.fn(async () => voci) })}><RouterProvider router={router} /></ApiItinerarioProvider>)
}
afterEach(() => vi.unstubAllGlobals())

describe('In viaggio', () => {
  it('prima della partenza: quanti giorni mancano', async () => {
    apri('2027-08-05T12:00:00Z')
    expect(await screen.findByText(/Mancano 10 giorni/)).toBeInTheDocument()
  })

  it('durante: prossima tappa con conto alla rovescia, meteo all\'ora della visita, Portami lì e scheda', async () => {
    apri('2027-08-16T11:15:00Z') // 07:15 a New York
    const carta = await screen.findByRole('region', { name: 'Prossima tappa' })
    expect(within(carta).getByRole('heading', { name: 'Empire State Building' })).toBeInTheDocument()
    expect(carta).toHaveTextContent('tra 2 h 15 min')
    expect(await within(carta).findByText(/28°/)).toBeInTheDocument()
    expect(carta).toHaveTextContent('Sereno')
    expect(within(carta).getByRole('link', { name: /Portami lì/ })).toHaveAttribute('href', expect.stringContaining('google'))
    expect(within(carta).getByRole('link', { name: /Timbro, audioguida e giochi/ })).toHaveAttribute('href', '/luogo/empire-state-building')
    expect(screen.getByRole('region', { name: 'Poi oggi' })).toHaveTextContent('Pizza newyorkese')
    expect(screen.getByText(/New York · giorno 2/)).toBeInTheDocument()
  })

  it('tappa in corso: "adesso"', async () => {
    apri('2027-08-16T14:00:00Z') // 10:00 a New York
    expect(await screen.findByRole('region', { name: 'Prossima tappa' })).toHaveTextContent('Adesso')
  })

  it('nessuna tappa nell\'itinerario: lo dice', async () => {
    apri('2027-08-16T14:00:00Z', [])
    expect(await screen.findByText(/Nessuna tappa in programma/)).toBeInTheDocument()
  })

  it('a viaggio finito: invito a "Il nostro viaggio"', async () => {
    apri('2027-09-05T12:00:00Z')
    expect(await screen.findByRole('link', { name: /Il nostro viaggio/ })).toHaveAttribute('href', '/il-nostro-viaggio')
  })

  it('mappa offline: istruzioni per salvare l\'area in Google Maps', async () => {
    apri('2027-08-16T14:00:00Z')
    expect(await screen.findByText(/Mappa offline/)).toBeInTheDocument()
    expect(screen.getByText(/Mappe offline/)).toBeInTheDocument()
  })
})
