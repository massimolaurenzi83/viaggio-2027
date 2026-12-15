import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import AttivaImpronta from './AttivaImpronta'
import { ErroreImprontaAnnullata } from '../lib/impronta'

const attivaImpronta = vi.fn()
vi.mock('../lib/SessioneContext', () => ({ useSessioneOpzionale: () => ({ attivaImpronta }) }))
const disponibile = vi.fn(async () => true)
vi.mock('../lib/impronta', async (orig) => ({ ...(await orig<typeof import('../lib/impronta')>()), improntaDisponibile: () => disponibile() }))

beforeEach(() => { localStorage.clear(); attivaImpronta.mockReset(); disponibile.mockResolvedValue(true) })

describe('Attiva l\'impronta', () => {
  it('nella Home invita ad attivarla, e dopo sparisce', async () => {
    attivaImpronta.mockImplementation(async () => { localStorage.setItem('viaggio-2027:impronta', '1') })
    render(<AttivaImpronta />)
    fireEvent.click(await screen.findByRole('button', { name: /Attiva l'impronta/ }))
    await waitFor(() => expect(attivaImpronta).toHaveBeenCalled())
    await waitFor(() => expect(screen.queryByRole('button', { name: /Attiva l'impronta/ })).not.toBeInTheDocument())
  })

  it('nella Home non c\'è se è già attiva o se il telefono non ha l\'impronta', async () => {
    localStorage.setItem('viaggio-2027:impronta', '1')
    const { unmount } = render(<AttivaImpronta />)
    await waitFor(() => expect(disponibile).toHaveBeenCalled())
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    unmount()
    localStorage.clear()
    disponibile.mockResolvedValue(false)
    render(<AttivaImpronta />)
    await waitFor(() => expect(disponibile).toHaveBeenCalledTimes(2))
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('in "Chi sei" dice se è attiva', async () => {
    localStorage.setItem('viaggio-2027:impronta', '1')
    render(<AttivaImpronta profilo />)
    expect(await screen.findByText(/Accesso con impronta attivo su questo telefono/)).toBeInTheDocument()
  })

  it('se l\'attivazione fallisce lo dice (ma non se è stata annullata)', async () => {
    attivaImpronta.mockRejectedValueOnce(new Error('rete')).mockRejectedValueOnce(new ErroreImprontaAnnullata('x'))
    render(<AttivaImpronta />)
    fireEvent.click(await screen.findByRole('button', { name: /Attiva l'impronta/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Non sono riuscito/)
    fireEvent.click(screen.getByRole('button', { name: /Attiva l'impronta/ }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('in "Chi sei" mostra il codice personale salvato, da copiare', async () => {
    localStorage.setItem('viaggio-2027:codice', 'K7M2QX9P')
    const scrivi = vi.fn(async () => {})
    Object.assign(navigator, { clipboard: { writeText: scrivi } })
    render(<AttivaImpronta profilo />)
    expect(await screen.findByText('K7M2-QX9P')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Copia/ }))
    await waitFor(() => expect(scrivi).toHaveBeenCalledWith('K7M2-QX9P'))
  })
})
