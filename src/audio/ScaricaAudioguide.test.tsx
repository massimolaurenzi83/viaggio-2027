import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ScaricaAudioguide from './ScaricaAudioguide'

function cacheFinta() {
  const dentro = new Set<string>()
  vi.stubGlobal('caches', { open: vi.fn(async () => ({ match: async (u: string) => (dentro.has(u) ? new Response('x') : undefined), put: async (u: string) => { dentro.add(u) } })) })
}
afterEach(() => vi.unstubAllGlobals())

describe('ScaricaAudioguide', () => {
  it('nessun luogo con audioguida → niente', () => {
    cacheFinta()
    const { container } = render(<ScaricaAudioguide slugs={['pizza']} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('scarica classica ed express dei luoghi con audioguida e poi dice che sono pronte', async () => {
    cacheFinta()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('mp3')))
    render(<ScaricaAudioguide slugs={['chichen-itza', 'pizza', 'chichen-itza']} />)
    expect(await screen.findByText(/0 di 2 file/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: "Scarica le audioguide per l'offline" }))
    expect(await screen.findByText(/Audioguide pronte anche senza rete \(1\)/)).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('se qualcosa non arriva lo dice', async () => {
    cacheFinta()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })))
    render(<ScaricaAudioguide slugs={['chichen-itza']} />)
    await userEvent.click(await screen.findByRole('button', { name: "Scarica le audioguide per l'offline" }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/riprova/)
  })
})
