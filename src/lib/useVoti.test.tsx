import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ApiVotiProvider } from './ApiVotiContext'
import { useVoti } from './useVoti'
import { apiFinta } from '../test/apiFinta'
import { ErroreVotazioneChiusa } from './voti'

function avvolgi(api: ReturnType<typeof apiFinta>) {
  return ({ children }: { children: ReactNode }) => <ApiVotiProvider api={api}>{children}</ApiVotiProvider>
}

describe('useVoti', () => {
  it('carica voti, stato e avanzamento e si mette in ascolto', async () => {
    const api = apiFinta({ mieiVoti: vi.fn(async () => new Map([['moma', 5]])) })
    const { result } = renderHook(() => useVoti(), { wrapper: avvolgi(api) })
    await waitFor(() => expect(result.current.pronto).toBe(true))
    expect(result.current.voti.get('moma')).toBe(5)
    expect(result.current.avanzamento).toHaveLength(2)
    expect(api.ascolta).toHaveBeenCalled()
  })

  it('il voto compare subito', async () => {
    const api = apiFinta()
    const { result } = renderHook(() => useVoti(), { wrapper: avvolgi(api) })
    await waitFor(() => expect(result.current.pronto).toBe(true))
    await act(() => result.current.vota('moma', 6))
    expect(result.current.voti.get('moma')).toBe(6)
    expect(api.vota).toHaveBeenCalledWith('moma', 6)
  })

  it('se il server rifiuta, il voto torna com\'era e l\'errore arriva a chi ha votato', async () => {
    const api = apiFinta({
      mieiVoti: vi.fn(async () => new Map([['moma', 2]])),
      vota: vi.fn(async () => { throw new ErroreVotazioneChiusa('votazione chiusa') }),
    })
    const { result } = renderHook(() => useVoti(), { wrapper: avvolgi(api) })
    await waitFor(() => expect(result.current.pronto).toBe(true))
    await act(async () => {
      await expect(result.current.vota('moma', 6)).rejects.toBeInstanceOf(ErroreVotazioneChiusa)
    })
    expect(result.current.voti.get('moma')).toBe(2)
  })

  it('rete assente al caricamento: errore, non pronto', async () => {
    const api = apiFinta({ stato: vi.fn(async () => { throw new Error('rete') }) })
    const { result } = renderHook(() => useVoti(), { wrapper: avvolgi(api) })
    await waitFor(() => expect(result.current.errore).toBe(true))
    expect(result.current.pronto).toBe(false)
  })
})
