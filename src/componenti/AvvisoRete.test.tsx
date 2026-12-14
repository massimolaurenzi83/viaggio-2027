import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import AvvisoRete from './AvvisoRete'
import { avvisaRete } from '../lib/avvisoRete'

describe('avviso "senza rete"', () => {
  it('quando un salvataggio non arriva al server compare un avviso, che poi sparisce', async () => {
    render(<AvvisoRete durata={50} />)
    expect(screen.queryByRole('alert')).toBeNull()
    act(() => avvisaRete())
    expect(screen.getByRole('alert')).toHaveTextContent('Senza rete: non salvato, riprova')
    await act(() => new Promise((r) => setTimeout(r, 80)))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
