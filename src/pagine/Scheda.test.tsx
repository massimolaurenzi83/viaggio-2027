import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Scheda from './Scheda'
import { AudioProvider } from '../audio/AudioContext'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { apiGiochiFinta } from '../test/apiGiochiFinta'
import { ApiPrenotazioniProvider } from '../lib/ApiPrenotazioniContext'
import { apiPrenotazioniFinta } from '../test/apiPrenotazioniFinta'
import type { Prenotazione } from '../lib/prenotazioni'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return {
  LUOGHI: TUTTI,
  luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s),
  luoghiDi: (p: string) => TUTTI.filter((l) => l.paese === p),
}
})

function apri(slug: string, prenotazioni: Prenotazione[] = []) {
  const router = createMemoryRouter([{ path: '/luogo/:slug', element: <Scheda /> }], { initialEntries: [`/luogo/${slug}`] })
  render(<AudioProvider><ApiPrenotazioniProvider api={apiPrenotazioniFinta({ lista: vi.fn(async () => prenotazioni) })}><ApiGiochiProvider api={apiGiochiFinta()}><RouterProvider router={router} /></ApiGiochiProvider></ApiPrenotazioniProvider></AudioProvider>)
}

describe('Scheda', () => {
  it('mostra contenuti, Aurora, crediti, mappa, biglietti, ora locale e video', () => {
    apri('empire-state-building')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Empire State Building')
    expect(screen.getByRole('heading', { name: 'Il lato di Aurora' })).toBeInTheDocument()
    expect(screen.getByText('King Kong ci è salito senza biglietto.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Anna Bianchi · CC BY-SA 4.0/ })).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Esb.jpg')
    expect(screen.getByRole('link', { name: /Apri in Google Maps/ }).getAttribute('href')).toContain('query=Empire%20State%20Building')
    expect(screen.getByRole('link', { name: /Biglietti/ })).toHaveAttribute('href', 'https://www.esbnyc.com')
    expect(screen.getByText(/rispetto all'Italia/)).toBeInTheDocument()
    expect(screen.getByText(/Dati indicativi, da verificare per agosto 2027/)).toBeInTheDocument()
  })

  it('il video parte solo al tocco: prima anteprima, poi il lettore YouTube', () => {
    apri('empire-state-building')
    expect(screen.queryByTitle('Empire State in 4K')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Guarda: Empire State in 4K' }))
    const lettore = screen.getByTitle('Empire State in 4K')
    expect(lettore.getAttribute('src')).toContain('youtube-nocookie.com/embed/abcdefghijk')
    expect(lettore.getAttribute('src')).toContain('autoplay=1')
  })

  it('con una foto e senza video non mostra la sezione video', () => {
    apri('pizza')
    expect(screen.queryByRole('heading', { name: 'Video' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Mario Rossi · CC BY 2.0/ })).toBeInTheDocument()
  })

  it('il ritorno porta al catalogo del paese', () => {
    apri('cenote-suytun')
    expect(screen.getByRole('link', { name: /Torna ai luoghi/ })).toHaveAttribute('href', '/luoghi/mx')
  })

  it('slug sconosciuto: "Luogo non trovato" con ritorno al catalogo', () => {
    apri('non-esiste')
    expect(screen.getByText('Luogo non trovato')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Torna ai luoghi/ })).toHaveAttribute('href', '/luoghi/ny')
  })

  it('con un biglietto prenotato mostra "Già pagato"', async () => {
    apri('empire-state-building', [{
      id: 'b1', tipo: 'biglietto', titolo: 'Biglietto Empire State Building', data: '2027-08-16', fuso: null, slug: 'empire-state-building',
      allegato: null, creatoDa: 'c', dati: { luogo: 'empire-state-building', data: '2027-08-16', ora: '19:30', codice: 'Q1' },
    }])
    expect(await screen.findByRole('link', { name: /Già pagato · 16\/08 ore 19:30/ })).toHaveAttribute('href', '/prenotazioni')
  })
})
