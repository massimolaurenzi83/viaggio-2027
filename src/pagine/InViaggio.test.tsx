import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { act, render, screen, within } from '@testing-library/react'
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

let impostaOra: (d: Date) => void = () => {}
function ConOrologio({ iniziale }: { iniziale: Date }) {
  const [o, setO] = useState(iniziale)
  impostaOra = setO
  return <InViaggio ora={o} />
}
function apriConOrologio(ora: string, invia: () => Promise<Response>) {
  const fetchFinto = vi.fn(invia)
  vi.stubGlobal('fetch', fetchFinto)
  const router = createMemoryRouter([{ path: '/', element: <ConOrologio iniziale={new Date(ora)} /> }, { path: '/luogo/:slug', element: <p>scheda</p> }])
  render(<ApiItinerarioProvider api={apiItinerarioFinta({ voci: vi.fn(async () => VOCI) })}><RouterProvider router={router} /></ApiItinerarioProvider>)
  return fetchFinto
}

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

  it('la prossima tappa è domani: "tra 1 giorno" e l\'elenco si chiama "Poi domani"', async () => {
    apri('2027-08-15T12:00:00Z')
    expect(await screen.findByText('tra 1 giorno')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Poi domani' })).toHaveTextContent(/Sera/)
    expect(screen.queryByRole('region', { name: 'Poi oggi' })).toBeNull()
  })

  it('il meteo non si riscarica a ogni scatto dell\'orologio (roaming)', async () => {
    const fetchFinto = apriConOrologio('2027-08-16T11:15:00Z', async () => new Response(JSON.stringify(METEO)))
    await screen.findByText(/28°/)
    await act(async () => { impostaOra(new Date('2027-08-16T11:15:30Z')) })
    await act(async () => { impostaOra(new Date('2027-08-16T11:16:00Z')) })
    expect(fetchFinto).toHaveBeenCalledTimes(1)
  })

  it('senza rete, la tappa successiva non mostra il meteo di quella precedente', async () => {
    let rete = true
    apriConOrologio('2027-08-16T11:15:00Z', async () => { if (!rete) throw new Error('offline'); return new Response(JSON.stringify(METEO)) })
    await screen.findByText(/28°/)
    rete = false
    await act(async () => { impostaOra(new Date('2027-08-16T18:45:00Z')) }) // 14:45 a NY: prossima è la pizza della sera
    const carta = await screen.findByRole('region', { name: 'Prossima tappa' })
    await vi.waitFor(() => expect(within(carta).getByRole('heading', { name: 'Pizza newyorkese' })).toBeInTheDocument())
    await act(() => new Promise((r) => setTimeout(r, 20)))
    expect(carta).not.toHaveTextContent('28°')
  })
})
