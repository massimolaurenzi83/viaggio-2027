import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import Quiz from './Quiz'

vi.mock('../lib/SessioneContext', () => ({ usePartecipanteOpzionale: () => ({ id: 'id-aurora', nome: 'Aurora', colore: '#FF2E88' }) }))
const monta = (api = apiGiochiFinta()) => { render(<ApiGiochiProvider api={api}><Quiz slug="chichen-itza" /></ApiGiochiProvider>); return api }

describe('Quiz del luogo', () => {
  it('nessun quiz per il luogo → niente', () => {
    const { container } = render(<ApiGiochiProvider api={apiGiochiFinta()}><Quiz slug="pizza" /></ApiGiochiProvider>)
    expect(container).toBeEmptyDOMElement()
  })

  it('una domanda alla volta: risposta giusta, spiegazione, poi la successiva e il totale', async () => {
    const api = monta()
    await userEvent.click(await screen.findByRole('button', { name: 'Fai il quiz' }))
    expect(screen.getByText(/Quanti gradini/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '365' }))
    expect(api.rispondiQuiz).toHaveBeenCalledWith('chichen-itza', 0, true)
    expect(screen.getByText(/Giusto! \+5/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '91' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    await userEvent.click(screen.getByRole('button', { name: 'Non succede niente' }))
    expect(api.rispondiQuiz).toHaveBeenLastCalledWith('chichen-itza', 1, false)
    expect(screen.getByText(/quetzal, l'uccello sacro/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    await userEvent.click(screen.getByRole('button', { name: 'Con fianchi, ginocchia e gomiti' }))
    await userEvent.click(screen.getByRole('button', { name: 'Vedi il risultato' }))
    expect(screen.getByText('2 su 3')).toBeInTheDocument()
  })

  it('senza rete la risposta non si perde: si può ridare', async () => {
    const api = apiGiochiFinta()
    vi.mocked(api.rispondiQuiz).mockRejectedValueOnce(new Error('rete'))
    monta(api)
    await userEvent.click(await screen.findByRole('button', { name: 'Fai il quiz' }))
    await userEvent.click(screen.getByRole('button', { name: '365' }))
    await vi.waitFor(() => expect(screen.getByRole('button', { name: '365' })).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: '365' }))
    expect(api.rispondiQuiz).toHaveBeenCalledTimes(2)
    expect(screen.getByText(/Giusto! \+5/)).toBeInTheDocument()
  })

  it('già fatto: mostra il risultato e non lo rifà', async () => {
    monta(apiGiochiFinta({ risposte: [0, 1, 2].map((d) => ({ partecipante: ID.Aurora, slug: 'chichen-itza', domanda: d, giusta: d !== 1 })) }))
    expect(await screen.findByText('2 su 3')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Fai il quiz' })).toBeNull()
  })
})
