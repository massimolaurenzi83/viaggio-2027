import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import StatoNotifiche from './StatoNotifiche'

const stato = vi.fn()
const chiediPermesso = vi.fn()
const iscrivi = vi.fn()
vi.mock('./push', () => ({ statoNotifiche: () => stato(), chiediPermesso: () => chiediPermesso(), iscrivi: (...a: unknown[]) => iscrivi(...a) }))

beforeEach(() => { stato.mockReset(); chiediPermesso.mockReset(); iscrivi.mockReset() })

describe('Stato delle notifiche', () => {
  it('attive', async () => {
    stato.mockResolvedValue('attive')
    render(<StatoNotifiche />)
    expect(await screen.findByText(/Notifiche attive su questo telefono/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('browser che non le supporta: dice di aprire in Chrome (o di installare su iPhone)', async () => {
    stato.mockResolvedValue('non-supportate')
    render(<StatoNotifiche />)
    expect(await screen.findByText(/non supporta le notifiche/)).toBeInTheDocument()
    expect(screen.getByText(/Chrome/)).toBeInTheDocument()
  })

  it('permesso negato: spiega come riattivarlo', async () => {
    stato.mockResolvedValue('negate')
    render(<StatoNotifiche />)
    expect(await screen.findByText(/Permesso negato/)).toBeInTheDocument()
    expect(screen.getByText(/Autorizzazioni/)).toBeInTheDocument()
  })

  it('da attivare o iscrizione mancante: "Riprova ad attivarle" chiede il permesso e iscrive il telefono', async () => {
    stato.mockResolvedValueOnce('non-iscritto').mockResolvedValue('attive')
    chiediPermesso.mockResolvedValue('granted')
    iscrivi.mockResolvedValue(undefined)
    render(<StatoNotifiche />)
    fireEvent.click(await screen.findByRole('button', { name: /Riprova ad attivarle/ }))
    await waitFor(() => expect(iscrivi).toHaveBeenCalled())
    expect(await screen.findByText(/Notifiche attive su questo telefono/)).toBeInTheDocument()
  })

  it('se l\'iscrizione fallisce lo dice', async () => {
    stato.mockResolvedValue('da-attivare')
    chiediPermesso.mockResolvedValue('granted')
    iscrivi.mockRejectedValue(new Error('rete'))
    render(<StatoNotifiche />)
    fireEvent.click(await screen.findByRole('button', { name: /Riprova ad attivarle/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Non sono riuscito/)
  })

  it("se il telefono non risponde (permesso nascosto) dopo l'attesa sblocca il tasto e spiega cosa fare", async () => {
    stato.mockResolvedValue('da-attivare')
    chiediPermesso.mockReturnValue(new Promise(() => {}))
    render(<StatoNotifiche attesa={50} />)
    fireEvent.click(await screen.findByRole('button', { name: /Riprova ad attivarle/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Il telefono non risponde/)
    expect(screen.getByRole('alert')).toHaveTextContent(/permesso/)
    expect(screen.getByRole('button', { name: /Riprova ad attivarle/ })).toBeEnabled()
  })

  it("mostra il motivo preciso dell'errore", async () => {
    stato.mockResolvedValue('non-iscritto')
    chiediPermesso.mockResolvedValue('granted')
    iscrivi.mockRejectedValue(new DOMException('Registration failed - push service error', 'AbortError'))
    render(<StatoNotifiche />)
    fireEvent.click(await screen.findByRole('button', { name: /Riprova ad attivarle/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/AbortError: Registration failed - push service error/)
  })

  it('permesso non dato: lo dice', async () => {
    stato.mockResolvedValue('da-attivare')
    chiediPermesso.mockResolvedValue('default')
    render(<StatoNotifiche />)
    fireEvent.click(await screen.findByRole('button', { name: /Riprova ad attivarle/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/permesso non è stato dato/)
    expect(iscrivi).not.toHaveBeenCalled()
  })
})
