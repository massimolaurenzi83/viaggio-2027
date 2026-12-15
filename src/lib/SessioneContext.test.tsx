import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessioneProvider, useSessione } from './SessioneContext'
import type { ClientSessione } from './sessione'

function Sonda() {
  const s = useSessione()
  return (
    <div>
      <span data-testid="stato">{s.stato}</span>
      <span data-testid="nome">{s.partecipante?.nome ?? '-'}</span>
      <span data-testid="offline">{s.offline ? 'offline' : 'in linea'}</span>
      <button onClick={s.riprova}>riprova</button>
      <button onClick={() => s.accedi('K7M2QX9P')}>accedi</button>
    </div>
  )
}

const client = (rpc: ReturnType<typeof vi.fn>) => ({
  auth: {
    getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } }, error: null })),
    signInAnonymously: vi.fn(),
  },
  rpc,
}) as unknown as ClientSessione

afterEach(() => localStorage.clear())

describe('SessioneProvider', () => {
  it('senza rete riprende l\'ultimo partecipante salvato sul telefono (in viaggio, app riaperta)', async () => {
    const ok = vi.fn(async () => ({ data: [{ id: 'p1', nome: 'Aurora', colore: '#FF7A3D', is_admin: false, avatar: 'a', trailer_visto: true }], error: null }))
    const { unmount } = render(<SessioneProvider client={client(ok)}><Sonda /></SessioneProvider>)
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('pronto'))
    unmount()
    render(<SessioneProvider client={client(vi.fn(async () => { throw new TypeError('Failed to fetch') }))}><Sonda /></SessioneProvider>)
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('pronto'))
    expect(screen.getByTestId('nome')).toHaveTextContent('Aurora')
    expect(screen.getByTestId('offline')).toHaveTextContent('offline')
  })

  it('un dispositivo scollegato dimentica la copia salvata', async () => {
    localStorage.setItem('viaggio-2027:partecipante', JSON.stringify({ id: 'p1', nome: 'Aurora' }))
    render(<SessioneProvider client={client(vi.fn(async () => ({ data: [], error: null })))}><Sonda /></SessioneProvider>)
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('ospite'))
    expect(localStorage.getItem('viaggio-2027:partecipante')).toBeNull()
  })

  it('passa a pronto con il partecipante collegato', async () => {
    const rpc = vi.fn(async () => ({ data: [{ id: 'p1', nome: 'Aurora', colore: '#FF7A3D', is_admin: false }], error: null }))
    render(<SessioneProvider client={client(rpc)}><Sonda /></SessioneProvider>)
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('pronto'))
    expect(screen.getByTestId('nome')).toHaveTextContent('Aurora')
  })

  it('passa a ospite se il dispositivo non è collegato', async () => {
    render(<SessioneProvider client={client(vi.fn(async () => ({ data: [], error: null })))}><Sonda /></SessioneProvider>)
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('ospite'))
  })

  it('passa a errore se il server non risponde e riprova ricarica', async () => {
    const rpc = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ data: [], error: null })
    render(<SessioneProvider client={client(rpc)}><Sonda /></SessioneProvider>)
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('errore'))
    await userEvent.click(screen.getByText('riprova'))
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('ospite'))
  })

  it("un caricamento iniziale lento non annulla l'accesso appena fatto", async () => {
    let rispondiChiSono!: (v: unknown) => void
    const rpc = vi.fn((fn: string) => fn === 'chi_sono'
      ? new Promise((r) => { rispondiChiSono = r })
      : Promise.resolve({ data: [{ id: 'p1', nome: 'Biagio', colore: '#28E0C8', is_admin: false }], error: null }))
    render(<SessioneProvider client={client(rpc)}><Sonda /></SessioneProvider>)
    await userEvent.click(screen.getByText('accedi'))
    await waitFor(() => expect(screen.getByTestId('stato')).toHaveTextContent('pronto'))
    rispondiChiSono({ data: [], error: null })
    await new Promise((r) => setTimeout(r, 20))
    expect(screen.getByTestId('stato')).toHaveTextContent('pronto')
    expect(screen.getByTestId('nome')).toHaveTextContent('Biagio')
    // Il codice resta sul telefono: in "Chi sei" si può copiare e salvare.
    expect(localStorage.getItem('viaggio-2027:codice')).toBe('K7M2QX9P')
  })
})
