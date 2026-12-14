import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import { ApiItinerarioProvider } from './ApiItinerarioContext'
import { useItinerario } from './useItinerario'
import { apiItinerarioFinta, IMPOSTAZIONI, VOCI } from '../test/apiItinerarioFinta'
import type { Attivita } from './itinerario'

function Sonda() {
  const d = useItinerario()
  return <p data-testid="s">{`${d.pronto ? 'pronto' : 'attesa'}|${d.errore ? 'errore' : 'ok'}|${d.voci.length}`}</p>
}
const monta = (api: ReturnType<typeof apiItinerarioFinta>) => render(<ApiItinerarioProvider api={api}><Sonda /></ApiItinerarioProvider>)
const att = { id: 'x' } as unknown as Attivita

afterEach(() => { localStorage.clear(); vi.useRealTimers() })

describe('useItinerario', () => {
  it('senza rete mostra l\'ultima copia salvata sul telefono', async () => {
    const { unmount } = monta(apiItinerarioFinta({ voci: vi.fn(async () => VOCI) }))
    await waitFor(() => expect(screen.getByTestId('s')).toHaveTextContent('pronto|ok|2'))
    unmount()
    monta(apiItinerarioFinta({ impostazioni: vi.fn(async () => { throw new TypeError('Failed to fetch') }) }))
    expect(screen.getByTestId('s')).toHaveTextContent('pronto|ok|2')
    await waitFor(() => expect(screen.getByTestId('s')).toHaveTextContent('pronto|errore|2'))
  })

  it('tanti eventi ravvicinati → un solo ricaricamento', async () => {
    const api = apiItinerarioFinta()
    monta(api)
    await waitFor(() => expect(api.voci).toHaveBeenCalledTimes(1))
    vi.useFakeTimers()
    act(() => { for (let i = 0; i < 40; i++) api.arriva(att) })
    await act(async () => { await vi.advanceTimersByTimeAsync(400) })
    expect(api.voci).toHaveBeenCalledTimes(2)
  })

  it('una risposta vecchia arrivata per ultima non sovrascrive quella nuova', async () => {
    let rispondiVecchia!: (v: typeof VOCI) => void
    const voci = vi.fn()
      .mockImplementationOnce(() => new Promise((r) => { rispondiVecchia = r }))
      .mockImplementation(async () => VOCI)
    const api = apiItinerarioFinta({ voci, impostazioni: vi.fn(async () => IMPOSTAZIONI) })
    monta(api)
    act(() => api.arriva(att))
    await waitFor(() => expect(screen.getByTestId('s')).toHaveTextContent('pronto|ok|2'))
    await act(async () => { rispondiVecchia([]) })
    expect(screen.getByTestId('s')).toHaveTextContent('pronto|ok|2')
  })
})
