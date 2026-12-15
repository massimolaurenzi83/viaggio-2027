import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiVotiProvider } from '../lib/ApiVotiContext'
import { apiFinta } from '../test/apiFinta'
import type { StatoPronti } from '../lib/voti'
import type { Partecipante } from '../lib/sessione'
import Pronti from './Pronti'

const io = (nome: string): Partecipante => ({ id: 'c', nome, colore: '#FF4FA0', isAdmin: false, avatar: 'plane', preferenze: {}, trailerVisto: true })
const STATO: StatoPronti = {
  mie_voci: ['passaporto', 'costume'],
  gruppo: [{ voce: 'gruppo-assicurazione', chi: 'Biagio' }],
  mie: [{ id: 7, testo: 'Felpa rossa', fatta: false }],
  persone: [
    { id: 'c', nome: 'Ciccio', avatar: 'plane', colore: '#FF4FA0', voci: 2, mie: 1, mie_fatte: 0 },
    { id: 'b', nome: 'Biagio', avatar: null, colore: '#28E0C8', voci: 0, mie: 0, mie_fatte: 0 },
  ],
}

function apri(nome = 'Ciccio', stato: StatoPronti = STATO) {
  const api = apiFinta({ pronti: vi.fn(async () => structuredClone(stato)) })
  const router = createMemoryRouter([{ path: '/pronti', element: <Pronti partecipante={io(nome)} /> }], { initialEntries: ['/pronti'] })
  render(<ApiVotiProvider api={api}><RouterProvider router={router} /></ApiVotiProvider>)
  return api
}

describe('Pronti a partire', () => {
  it('mostra gli anelli di tutti con la percentuale (le voci di gruppo contano per tutti)', async () => {
    apri()
    // Ciccio: 2 voci + 1 di gruppo su 4 documenti + 4 di gruppo + 10 in valigia + 1 sua = 19 → 16%
    expect(await screen.findByRole('img', { name: 'Ciccio: 16%' })).toBeInTheDocument()
    // Biagio: 1 di gruppo su 18 → 6%
    expect(screen.getByRole('img', { name: 'Biagio: 6%' })).toBeInTheDocument()
  })

  it('le mie spunte, quelle di gruppo con chi le ha fatte, e i link ufficiali', async () => {
    apri()
    expect(await screen.findByRole('checkbox', { name: /Passaporto controllato/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /ESTA approvata/ })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Assicurazione sanitaria per tutti/ })).toBeChecked()
    expect(screen.getByText(/Fatto da Biagio/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Sito ufficiale ESTA/ })).toHaveAttribute('href', 'https://esta.cbp.dhs.gov/')
    expect(screen.queryByText(/Documenti per minorenni/)).not.toBeInTheDocument()
  })

  it('per Aurora c\'è anche la voce dei documenti per minorenni', async () => {
    apri('Aurora')
    expect(await screen.findByRole('checkbox', { name: /Documenti per minorenni/ })).toBeInTheDocument()
  })

  it('spuntare salva subito', async () => {
    const api = apri()
    fireEvent.click(await screen.findByRole('checkbox', { name: /ESTA approvata/ }))
    await waitFor(() => expect(api.segnaPronto).toHaveBeenCalledWith('esta', true))
    expect(screen.getByRole('checkbox', { name: /ESTA approvata/ })).toBeChecked()
    fireEvent.click(screen.getByRole('checkbox', { name: /Passaporto controllato/ }))
    await waitFor(() => expect(api.segnaPronto).toHaveBeenCalledWith('passaporto', false))
  })

  it('valigia: aggiungo, spunto e tolgo le mie voci', async () => {
    const api = apri()
    const valigia = within(await screen.findByRole('region', { name: /La mia valigia/ }))
    fireEvent.click(valigia.getByRole('checkbox', { name: 'Felpa rossa' }))
    await waitFor(() => expect(api.segnaMia).toHaveBeenCalledWith(7, true))
    fireEvent.change(valigia.getByRole('textbox', { name: /Aggiungi/ }), { target: { value: '  Ombrello ' } })
    fireEvent.click(valigia.getByRole('button', { name: 'Aggiungi' }))
    await waitFor(() => expect(api.aggiungiMia).toHaveBeenCalledWith('Ombrello'))
    expect(await valigia.findByRole('checkbox', { name: 'Ombrello' })).toBeInTheDocument()
    fireEvent.click(valigia.getByRole('button', { name: 'Togli Felpa rossa' }))
    await waitFor(() => expect(api.togliMia).toHaveBeenCalledWith(7))
    expect(valigia.queryByText('Felpa rossa')).not.toBeInTheDocument()
  })

  it('se il salvataggio fallisce la spunta torna com\'era e compare un messaggio', async () => {
    const api = apri()
    vi.mocked(api.segnaPronto).mockRejectedValueOnce(new Error('rete'))
    fireEvent.click(await screen.findByRole('checkbox', { name: /ESTA approvata/ }))
    expect(await screen.findByText(/Non riesco a salvare/)).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /ESTA approvata/ })).not.toBeChecked()
  })
})
