import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import Home from './Home'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta } from '../test/apiFinta'
import type { Valore } from '../lib/voti'

const ambiente = vi.fn()
vi.mock('../lib/ambiente', () => ({ ambienteCorrente: () => ambiente() }))
vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p) }
})

function apri(isAdmin = false, api = apiFinta()) {
  render(<ApiVotiProvider api={api}><MemoryRouter><Home nome="Ciccio" isAdmin={isAdmin} /></MemoryRouter></ApiVotiProvider>)
}

describe('Home', () => {
  it('mostra il titolo del viaggio', () => {
    ambiente.mockReturnValue({ os: 'altro', installata: false, browserInterno: false })
    apri()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/NYC/i)
    expect(screen.getByText('Ciao Ciccio')).toBeInTheDocument()
  })

  it("sul telefono, finché l'app non è installata, ricorda di salvarla", () => {
    ambiente.mockReturnValue({ os: 'android', installata: false, browserInterno: false })
    apri()
    expect(screen.getByRole('link', { name: /Salva l'app sul telefono/ })).toHaveAttribute('href', '/installa')
  })

  it('porta ai luoghi di New York e del Messico e ai crediti', () => {
    ambiente.mockReturnValue({ os: 'altro', installata: false, browserInterno: false })
    apri()
    expect(screen.getByRole('link', { name: /New York/ })).toHaveAttribute('href', '/luoghi/ny')
    expect(screen.getByRole('link', { name: /Messico/ })).toHaveAttribute('href', '/luoghi/mx')
    expect(screen.getByRole('link', { name: /Crediti foto/ })).toHaveAttribute('href', '/crediti')
  })

  it("porta all'itinerario", () => {
    ambiente.mockReturnValue({ os: 'altro', installata: false, browserInterno: false })
    apri()
    expect(screen.getByRole('link', { name: /L'itinerario/ })).toHaveAttribute('href', '/itinerario/ny')
    expect(screen.getByRole('link', { name: /Prenotazioni/ })).toHaveAttribute('href', '/prenotazioni')
  })

  it('mostra a che punto è il proprio voto e porta a votare', async () => {
    ambiente.mockReturnValue({ os: 'altro', installata: true, browserInterno: false })
    apri(false, apiFinta({ mieiVoti: vi.fn(async () => new Map<string, Valore>([['empire-state-building', 3]])) }))
    expect(await screen.findByText('1/2')).toBeInTheDocument()
    expect(screen.getByText('0/1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Continua a votare/ })).toHaveAttribute('href', '/vota/ny')
    expect(screen.getByRole('link', { name: /Classifica/ })).toHaveAttribute('href', '/classifica/ny')
    expect(screen.getByRole('link', { name: /Rivedi il trailer/ })).toHaveAttribute('href', '/trailer')
    expect(screen.queryByRole('link', { name: /Admin/ })).not.toBeInTheDocument()
  })

  it("solo l'admin vede il pannello", () => {
    ambiente.mockReturnValue({ os: 'altro', installata: true, browserInterno: false })
    apri(true)
    expect(screen.getByRole('link', { name: /Admin/ })).toHaveAttribute('href', '/admin')
  })

  it("nell'app installata il promemoria non c'è", () => {
    ambiente.mockReturnValue({ os: 'ios', installata: true, browserInterno: false })
    apri()
    expect(screen.queryByRole('link', { name: /Salva l'app/ })).not.toBeInTheDocument()
  })
})
