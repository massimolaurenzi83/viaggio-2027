import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act } from 'react'
import { Microfono } from './Voce'

type Finto = { onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void }
let ultimo: Finto | null = null
afterEach(() => { delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition; sessionStorage.clear() })

function conDettatura() {
  ;(window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = function (this: Finto) {
    this.onerror = null; this.onend = null; this.start = vi.fn(); this.stop = vi.fn(); ultimo = this
  }
}

describe('Microfono', () => {
  it('dettatura non permessa (iPhone installato): lo dice e il microfono sparisce', async () => {
    conDettatura()
    render(<Microfono onTesto={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Detta la risposta' }))
    act(() => ultimo!.onerror!({ error: 'service-not-allowed' }))
    expect(screen.getByRole('status')).toHaveTextContent(/Dettatura non disponibile qui: scrivi la risposta/)
    expect(screen.queryByRole('button', { name: 'Detta la risposta' })).toBeNull()
  })

  it('niente voce sentita: invito a riprovare, il microfono resta', async () => {
    conDettatura()
    render(<Microfono onTesto={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Detta la risposta' }))
    act(() => ultimo!.onerror!({ error: 'no-speech' }))
    expect(screen.getByRole('status')).toHaveTextContent(/Non ho sentito/)
    expect(screen.getByRole('button', { name: 'Detta la risposta' })).toBeInTheDocument()
  })
})
