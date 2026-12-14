import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AudioProvider } from './AudioContext'
import { AudioguidaScheda, MiniLettore } from './Lettore'

let play: ReturnType<typeof vi.fn>
let pause: ReturnType<typeof vi.fn>
const audios: HTMLAudioElement[] = []
const AudioVero = window.Audio

beforeEach(() => {
  const fermo = (el: HTMLMediaElement, v: boolean) => Object.defineProperty(el, 'paused', { value: v, configurable: true })
  play = vi.fn(function (this: HTMLMediaElement) { fermo(this, false); this.dispatchEvent(new Event('play')); return Promise.resolve() })
  pause = vi.fn(function (this: HTMLMediaElement) { fermo(this, true); this.dispatchEvent(new Event('pause')) })
  vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockImplementation(play as never)
  vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(pause as never)
  audios.length = 0
  window.Audio = function () { const a = new AudioVero(); audios.push(a); return a } as unknown as typeof Audio
})
afterEach(() => { window.Audio = AudioVero; vi.restoreAllMocks() })

function monta(slug = 'chichen-itza', preferita?: 'classica' | 'express') {
  return render(<AudioProvider><AudioguidaScheda slug={slug} preferita={preferita} /><MiniLettore /></AudioProvider>)
}

describe('Audioguida', () => {
  it('nessun testo per il luogo → niente sezione', () => {
    monta('luogo-che-non-esiste')
    expect(screen.queryByRole('region', { name: 'Audioguida' })).toBeNull()
  })

  it('mette prima la versione preferita', () => {
    monta('chichen-itza', 'express')
    const bottoni = within(screen.getByRole('region', { name: 'Audioguida' })).getAllByRole('button')
    expect(bottoni[0]).toHaveAccessibleName("Ascolta l'audioguida Express")
  })

  it('avvia la classica: un solo lettore, mini-lettore in basso con il nome del luogo', async () => {
    monta()
    await userEvent.click(screen.getByRole('button', { name: "Ascolta l'audioguida Classica" }))
    expect(audios).toHaveLength(1)
    expect(audios[0].src).toMatch(/audio\/chichen-itza-classica\.mp3$/)
    const mini = screen.getByRole('region', { name: 'Lettore audioguida' })
    expect(within(mini).getByText(/Chich/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: "Pausa l'audioguida Classica" })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: "Ascolta l'audioguida Express" }))
    expect(audios).toHaveLength(1)
    expect(audios[0].src).toMatch(/chichen-itza-express\.mp3$/)
  })

  it('pausa dal mini-lettore e chiusura', async () => {
    monta()
    await userEvent.click(screen.getByRole('button', { name: "Ascolta l'audioguida Classica" }))
    const mini = screen.getByRole('region', { name: 'Lettore audioguida' })
    await userEvent.click(within(mini).getByRole('button', { name: 'Pausa' }))
    expect(pause).toHaveBeenCalled()
    await userEvent.click(within(mini).getByRole('button', { name: "Chiudi l'audioguida" }))
    expect(screen.queryByRole('region', { name: 'Lettore audioguida' })).toBeNull()
  })

  it('lettore a tutto schermo: trascrizione e velocità', async () => {
    monta()
    await userEvent.click(screen.getByRole('button', { name: "Ascolta l'audioguida Classica" }))
    await userEvent.click(screen.getByRole('button', { name: 'Apri il lettore' }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByLabelText('Trascrizione')).toHaveTextContent('Benvenuti a Chichén Itzá.')
    await userEvent.click(within(dialogo).getByRole('radio', { name: '1.5×' }))
    expect(audios[0].playbackRate).toBe(1.5)
    expect(within(dialogo).getByRole('radio', { name: '1.5×' })).toHaveAttribute('aria-checked', 'true')
  })

  it('MP3 mancante e niente voce del telefono → messaggio chiaro, nessun caricamento infinito', async () => {
    monta()
    await userEvent.click(screen.getByRole('button', { name: "Ascolta l'audioguida Classica" }))
    act(() => { audios[0].dispatchEvent(new Event('error')) })
    expect(screen.getByRole('alert')).toHaveTextContent(/serve la rete/)
    expect(within(screen.getByRole('region', { name: 'Lettore audioguida' })).getByRole('button', { name: 'Riprendi' })).toBeInTheDocument()
  })

  it('MP3 mancante con la voce del telefono → legge il testo e lo dice', async () => {
    const speak = vi.fn()
    Object.assign(window, { speechSynthesis: { speak, cancel: vi.fn(), pause: vi.fn(), resume: vi.fn(), paused: false } })
    vi.stubGlobal('SpeechSynthesisUtterance', function (this: { text: string }, t: string) { this.text = t })
    try {
      monta()
      await userEvent.click(screen.getByRole('button', { name: "Ascolta l'audioguida Express" }))
      act(() => { audios[0].dispatchEvent(new Event('error')) })
      expect(speak).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringMatching(/^Chichén Itzá in novanta secondi/) }))
      expect(screen.getByText(/voce del telefono/)).toBeInTheDocument()
    } finally {
      delete (window as { speechSynthesis?: unknown }).speechSynthesis
      vi.unstubAllGlobals()
    }
  })

  it('il tempo che scorre aggiorna la barra', async () => {
    monta()
    await userEvent.click(screen.getByRole('button', { name: "Ascolta l'audioguida Classica" }))
    Object.defineProperty(audios[0], 'duration', { value: 200, configurable: true })
    act(() => { audios[0].dispatchEvent(new Event('loadedmetadata')) })
    act(() => { audios[0].currentTime = 50; audios[0].dispatchEvent(new Event('timeupdate')) })
    await userEvent.click(screen.getByRole('button', { name: 'Apri il lettore' }))
    const barra = await screen.findByRole('slider', { name: 'Avanzamento' })
    expect(barra).toHaveValue('50')
    fireEvent.change(barra, { target: { value: '120' } })
    expect(audios[0].currentTime).toBe(120)
  })
})
