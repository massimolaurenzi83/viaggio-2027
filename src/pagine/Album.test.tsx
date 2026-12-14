import { describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiAlbumProvider } from '../lib/ApiAlbumContext'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { apiAlbumFinta, FOTO } from '../test/apiAlbumFinta'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import Album from './Album'

vi.mock('../lib/SessioneContext', () => ({ useSessione: () => ({ partecipante: { id: 'id-aurora', nome: 'Aurora', isAdmin: false } }) }))
vi.mock('../lib/immagini', () => ({ riduciFoto: async (f: Blob) => f }))
vi.mock('../album/zip', () => ({ creaZip: vi.fn(async () => new Blob(['zip'])) }))
vi.mock('../album/coda', () => ({ accodaOriginale: vi.fn(async () => {}), inviaOriginali: vi.fn(async () => {}) }))

function monta(album = apiAlbumFinta(), giochi = apiGiochiFinta()) {
  const router = createMemoryRouter([{ path: '/', element: <Album /> }])
  render(
    <ApiItinerarioProvider api={apiItinerarioFinta()}><ApiGiochiProvider api={giochi}><ApiAlbumProvider api={album}>
      <RouterProvider router={router} />
    </ApiAlbumProvider></ApiGiochiProvider></ApiItinerarioProvider>,
  )
  return album
}

describe('Album', () => {
  it('filtri per giorno, con "Altre" per le foto fuori dal viaggio', async () => {
    monta()
    const filtri = await screen.findByRole('radiogroup', { name: 'Quali foto' })
    expect(within(filtri).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Tutte (3)', 'NY 1 (1)', 'NY 2 (1)', 'Altre (1)'])
    await userEvent.click(within(filtri).getByRole('radio', { name: 'NY 2 (1)' }))
    expect(screen.getAllByRole('button', { name: /^Apri la foto/ })).toHaveLength(1)
  })

  it('le foto delle sfide entrano nell\'album', async () => {
    monta(apiAlbumFinta(), apiGiochiFinta({ sfide: [{ id: 's1', partecipante: ID.Biagio, slug: 'chichen-itza', foto: 'chichen-itza/s.jpg', il: '2027-08-22T15:00:00Z', cuori: [] }] }))
    expect(await screen.findByRole('button', { name: 'Apri la foto della sfida di Biagio' })).toBeInTheDocument()
  })

  it('a schermo intero: autore, luogo, cuore; si toglie solo la propria', async () => {
    const api = monta()
    await userEvent.click(await screen.findByRole('button', { name: 'Apri la foto di Biagio' }))
    const d = screen.getByRole('dialog')
    expect(d).toHaveTextContent('Biagio')
    expect(d).toHaveTextContent('Empire State Building')
    await userEvent.click(within(d).getByRole('button', { name: 'Togli il cuore' }))
    expect(api.cuore).toHaveBeenCalledWith('f1')
    expect(within(d).queryByRole('button', { name: 'Togli la foto' })).toBeNull()
    await userEvent.click(within(d).getByRole('button', { name: 'Chiudi' }))
    await userEvent.click(screen.getByRole('button', { name: 'Apri la foto di Aurora' }))
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Togli la foto' }))
    expect(api.togli).toHaveBeenCalledWith(expect.objectContaining({ id: 'f2' }))
  })

  it('scarica l\'album: tutte le foto in cartelle per giorno', async () => {
    const { creaZip } = await import('../album/zip')
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Blob(['img']))))
    URL.createObjectURL = vi.fn(() => 'blob:zip'); URL.revokeObjectURL = vi.fn()
    monta()
    await userEvent.click(await screen.findByRole('button', { name: /Scarica l'album/ }))
    await vi.waitFor(() => expect(creaZip).toHaveBeenCalled())
    const nomi = (vi.mocked(creaZip).mock.calls[0][0] as { nome: string }[]).map((f) => f.nome).sort()
    expect(nomi).toEqual(['Altre/03-Ciccio.jpg', 'New York giorno 1/02-Aurora.jpg', 'New York giorno 2/01-Biagio.jpg'])
    vi.unstubAllGlobals()
  })

  it('se arriva una foto nuova mentre ne guardo una, resta aperta la stessa', async () => {
    let avvisa = () => {}
    const nuova = { id: 'f9', autore: 'id-ciccio', percorso: 'f9.jpg', paese: 'ny' as const, giorno: 3, slug: null, scattataIl: '2027-08-17T19:00:00Z', statoHp: 'attesa' as const, cuori: [] }
    const lista = vi.fn().mockResolvedValueOnce(FOTO).mockResolvedValue([nuova, ...FOTO])
    monta(apiAlbumFinta({ lista, ascolta: vi.fn((f: () => void) => { avvisa = f; return () => {} }) }))
    await userEvent.click(await screen.findByRole('button', { name: 'Apri la foto di Biagio' }))
    await act(async () => { avvisa(); await new Promise((r) => setTimeout(r, 400)) })
    expect(lista).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('dialog')).toHaveTextContent('Biagio')
  })

  it('archivio: un link scaduto (risposta 400) non finisce nello zip e lo dice', async () => {
    const { creaZip } = await import('../album/zip')
    vi.mocked(creaZip).mockClear()
    vi.stubGlobal('fetch', vi.fn(async (u: string) => (u.includes('f2') ? new Response('scaduto', { status: 400 }) : new Response(new Blob(['img'])))))
    URL.createObjectURL = vi.fn(() => 'blob:zip'); URL.revokeObjectURL = vi.fn()
    monta()
    await userEvent.click(await screen.findByRole('button', { name: /Scarica l'album/ }))
    await vi.waitFor(() => expect(creaZip).toHaveBeenCalled())
    expect((vi.mocked(creaZip).mock.calls[0][0] as unknown[]).length).toBe(2)
    expect(await screen.findByText(/1 foto non sono arrivate/)).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('caricare più foto: giorno dalla data dello scatto, avanzamento, originale in coda per l\'HP', async () => {
    const { accodaOriginale } = await import('../album/coda')
    const api = monta()
    const f1 = new File(['a'], 'a.jpg', { type: 'image/jpeg', lastModified: Date.parse('2027-08-16T18:00:00Z') })
    const f2 = new File(['b'], 'b.jpg', { type: 'image/jpeg', lastModified: Date.parse('2027-03-01T10:00:00Z') })
    await userEvent.upload(await screen.findByLabelText('Carica foto'), [f1, f2])
    expect(api.carica).toHaveBeenCalledWith(expect.any(Blob), { paese: 'ny', giorno: 2, slug: null, scattataIl: '2027-08-16T18:00:00.000Z' })
    expect(api.carica).toHaveBeenCalledWith(expect.any(Blob), { paese: null, giorno: null, slug: null, scattataIl: '2027-03-01T10:00:00.000Z' })
    expect(accodaOriginale).toHaveBeenCalledTimes(2)
    expect(await screen.findByText('2 foto caricate')).toBeInTheDocument()
  })
})
