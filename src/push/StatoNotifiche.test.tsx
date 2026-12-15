import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import StatoNotifiche from './StatoNotifiche'

const stato = vi.fn()
const chiediPermesso = vi.fn()
const iscrivi = vi.fn()
vi.mock('./push', () => ({ statoNotifiche: () => stato(), chiediPermesso: () => chiediPermesso(), iscrivi: () => iscrivi() }))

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
})
