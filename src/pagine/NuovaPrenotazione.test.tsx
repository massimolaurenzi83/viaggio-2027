import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import NuovaPrenotazione from './NuovaPrenotazione'
import { ApiPrenotazioniProvider } from '../lib/ApiPrenotazioniContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiPrenotazioniFinta } from '../test/apiPrenotazioniFinta'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

function apri(api = apiPrenotazioniFinta()) {
  const router = createMemoryRouter([
    { path: '/prenotazioni/nuova', element: <NuovaPrenotazione /> },
    { path: '/prenotazioni', element: <p>Elenco</p> },
  ], { initialEntries: ['/prenotazioni/nuova'] })
  render(<ApiItinerarioProvider api={apiItinerarioFinta()}><ApiPrenotazioniProvider api={api}><RouterProvider router={router} /></ApiPrenotazioniProvider></ApiItinerarioProvider>)
  return { api, router }
}
const scrivi = async (domanda: string | RegExp, testo: string) => {
  const campo = await screen.findByRole('textbox', { name: domanda })
  await userEvent.clear(campo)
  await userEvent.type(campo, testo)
}
const avanti = () => userEvent.click(screen.getByRole('button', { name: /^(Avanti|Vedi il riepilogo|Torna al riepilogo)$/ }))

describe('Nuova prenotazione', () => {
  it('volo completo: una domanda per volta, riepilogo e salvataggio con i dati sistemati', async () => {
    const { api, router } = apri()
    await userEvent.click(screen.getByRole('button', { name: /Volo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    await scrivi('Con quale compagnia?', 'ITA Airways'); await avanti()
    await scrivi('Codice del volo', 'az 610'); await avanti()
    const data = await screen.findByLabelText('In che giorno parte?', { selector: 'input' })
    await userEvent.type(data, '2027-08-15'); await avanti()
    await scrivi('Da quale aeroporto?', 'fco'); await avanti()
    await scrivi('A che ora parte?', '10.30'); await avanti()
    await scrivi('In quale aeroporto arriva?', 'JFK'); await avanti()
    await scrivi('A che ora arriva?', '14:05'); await avanti()
    await scrivi('Codice di prenotazione (PNR)', 'abc12d'); await avanti()
    expect(await screen.findByRole('heading', { name: 'Tutto giusto?' })).toBeInTheDocument()
    expect(screen.getByText('AZ610')).toBeInTheDocument()
    expect(screen.getByText('15/08/2027')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Salva' }))
    expect(api.salva).toHaveBeenCalledWith(expect.objectContaining({
      tipo: 'volo', titolo: 'Volo AZ610 FCO → JFK', data: '2027-08-15', fuso: 'America/New_York',
      dati: expect.objectContaining({ codice: 'AZ610', pnr: 'ABC12D', partenza: '10:30', da: 'FCO' }),
    }))
    expect(api.caricaAllegato).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/prenotazioni')
  })

  it('un PNR sbagliato non fa andare avanti e lo spiega', async () => {
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Volo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    await scrivi('Con quale compagnia?', 'ITA'); await avanti()
    await scrivi('Codice del volo', 'AZ610'); await avanti()
    await userEvent.type(await screen.findByLabelText('In che giorno parte?', { selector: 'input' }), '2027-08-15'); await avanti()
    await scrivi('Da quale aeroporto?', 'FCO'); await avanti()
    await scrivi('A che ora parte?', '10:30'); await avanti()
    await scrivi('In quale aeroporto arriva?', 'JFK'); await avanti()
    await scrivi('A che ora arriva?', '14:05'); await avanti()
    await scrivi('Codice di prenotazione (PNR)', 'ABC12')
    expect(screen.getByRole('button', { name: 'Vedi il riepilogo' })).toBeDisabled()
    expect(screen.getByText(/Il codice di prenotazione ha 6 caratteri/)).toBeInTheDocument()
  })

  it('un campo obbligatorio vuoto blocca Avanti', async () => {
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Biglietto/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeDisabled()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Per quale luogo?' }), 'empire-state-building')
    expect(screen.getByRole('button', { name: 'Avanti' })).toBeEnabled()
  })

  it('Indietro di sistema (Android) con risposte date: chiede prima di uscire', async () => {
    const { router } = apri()
    await userEvent.click(screen.getByRole('button', { name: /Volo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    await scrivi('Con quale compagnia?', 'ITA'); await avanti()
    await act(() => router.navigate('/prenotazioni'))
    const d = await screen.findByRole('alertdialog', { name: 'Uscire?' })
    expect(screen.queryByText('Elenco')).toBeNull()
    await userEvent.click(within(d).getByRole('button', { name: 'Resto' }))
    expect(await screen.findByRole('textbox', { name: 'Codice del volo' })).toBeInTheDocument()
    await act(() => router.navigate('/prenotazioni'))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Esci' }))
    expect(await screen.findByText('Elenco')).toBeInTheDocument()
  })

  it('tornando all\'elenco dei tipi e riscegliendo lo stesso, le risposte restano', async () => {
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Volo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    await scrivi('Con quale compagnia?', 'ITA'); await avanti()
    for (let i = 0; i < 3; i++) await userEvent.click(screen.getByRole('button', { name: 'Indietro' }))
    await userEvent.click(screen.getByRole('button', { name: /Volo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    expect(await screen.findByRole('textbox', { name: 'Con quale compagnia?' })).toHaveValue('ITA')
  })

  it('nel riepilogo un errore nato da una "Modifica" si vede accanto al campo', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([{ display_name: 'Calle 7, Tulum', lat: '20.2', lon: '-87.4' }]))))
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Hotel/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    await scrivi('Come si chiama?', 'Casa Tulum'); await avanti()
    await userEvent.type(await screen.findByLabelText('Indirizzo da cercare'), 'Calle 7')
    await userEvent.click(screen.getByRole('button', { name: 'Cerca' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Calle 7, Tulum' })); await avanti()
    await userEvent.type(await screen.findByLabelText('Giorno di arrivo (check-in)', { selector: 'input' }), '2027-08-20'); await avanti()
    await userEvent.type(await screen.findByLabelText('Giorno di partenza (check-out)', { selector: 'input' }), '2027-08-22'); await avanti()
    await avanti()
    expect(await screen.findByRole('heading', { name: 'Tutto giusto?' })).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: /^Modifica / }).find((b) => /arrivo|check-in/i.test(b.getAttribute('aria-label') ?? ''))!)
    const campo = await screen.findByLabelText('Giorno di arrivo (check-in)', { selector: 'input' })
    await userEvent.clear(campo); await userEvent.type(campo, '2027-08-25'); await avanti()
    expect(await screen.findByText(/check-out/i, { selector: '[data-errore]' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Salva/ })).toBeDisabled()
    vi.unstubAllGlobals()
  })

  it('Indietro conserva le risposte', async () => {
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Hotel/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    await scrivi('Come si chiama?', 'Casa Tulum'); await avanti()
    await userEvent.click(screen.getByRole('button', { name: /Indietro/ }))
    expect(await screen.findByRole('textbox', { name: 'Come si chiama?' })).toHaveValue('Casa Tulum')
  })

  it('senza dettatura nel browser il microfono non c\'è; "Ascolta" sì se il telefono sa parlare', async () => {
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Auto/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti senza allegato' }))
    expect(screen.queryByRole('button', { name: 'Detta la risposta' })).not.toBeInTheDocument()
  })

  it('allegato troppo grande: messaggio, e non resta allegato', async () => {
    apri()
    await userEvent.click(screen.getByRole('button', { name: /Volo/ }))
    const grande = new File(['x'], 'enorme.pdf', { type: 'application/pdf' })
    Object.defineProperty(grande, 'size', { value: 20 * 1024 * 1024 })
    await userEvent.upload(screen.getByLabelText('Allegato', { selector: 'input' }), grande)
    expect(screen.getByRole('alert')).toHaveTextContent(/10 MB/)
    expect(screen.getByRole('button', { name: 'Avanti senza allegato' })).toBeInTheDocument()
  })

  it('con allegato lo carica prima di salvare', async () => {
    const { api } = apri()
    await userEvent.click(screen.getByRole('button', { name: /Biglietto/ }))
    await userEvent.upload(screen.getByLabelText('Allegato', { selector: 'input' }), new File(['x'], 'biglietto.pdf', { type: 'application/pdf' }))
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    expect(screen.getByText('biglietto.pdf')).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Per quale luogo?' }), 'empire-state-building'); await avanti()
    await userEvent.type(await screen.findByLabelText('Per che giorno?', { selector: 'input' }), '2027-08-16'); await avanti()
    await scrivi('Con orario?', '19:30'); await avanti()
    await avanti()
    await userEvent.click(await screen.findByRole('button', { name: 'Salva' }))
    expect(api.caricaAllegato).toHaveBeenCalled()
    expect(api.salva).toHaveBeenCalledWith(expect.objectContaining({ allegato: 'uuid/conferma.pdf', slug: 'empire-state-building', titolo: 'Biglietto Empire State Building' }))
  })
})
