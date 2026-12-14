import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { ApiPrenotazioniProvider, usePrenotazioni } from './ApiPrenotazioniContext'
import { apiPrenotazioniFinta, VOLO } from '../test/apiPrenotazioniFinta'

function Sonda() {
  const p = usePrenotazioni()
  return <p data-testid="s">{`${p.pronto ? 'pronto' : 'attesa'}|${p.errore ? 'errore' : 'ok'}|${p.lista.length}`}</p>
}
const monta = (api: ReturnType<typeof apiPrenotazioniFinta>) => render(<ApiPrenotazioniProvider api={api}><Sonda /></ApiPrenotazioniProvider>)

describe('usePrenotazioni', () => {
  it('senza rete mostra l\'ultima copia (codici e orari in viaggio)', async () => {
    const { unmount } = monta(apiPrenotazioniFinta({ lista: vi.fn(async () => [VOLO]) }))
    await waitFor(() => expect(screen.getByTestId('s')).toHaveTextContent('pronto|ok|1'))
    unmount()
    monta(apiPrenotazioniFinta({ lista: vi.fn(async () => { throw new TypeError('Failed to fetch') }) }))
    expect(screen.getByTestId('s')).toHaveTextContent('pronto|ok|1')
    await waitFor(() => expect(screen.getByTestId('s')).toHaveTextContent('pronto|errore|1'))
  })
})
