import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiItinerarioProvider } from '../lib/ApiItinerarioContext'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { ApiAlbumProvider } from '../lib/ApiAlbumContext'
import { apiItinerarioFinta } from '../test/apiItinerarioFinta'
import { apiGiochiFinta } from '../test/apiGiochiFinta'
import { apiAlbumFinta } from '../test/apiAlbumFinta'
import IlNostroViaggio from './IlNostroViaggio'

const video = vi.hoisted(() => ({ formato: null as string | null, registra: vi.fn() }))
vi.mock('../riepilogo/video', () => ({ formatoVideo: () => video.formato, registraVideo: video.registra }))

const musica = vi.hoisted(() => ({ avvia: vi.fn(), sposta: vi.fn(), ferma: vi.fn() }))
vi.mock('../riepilogo/musica', async (orig) => ({ ...(await orig<typeof import('../riepilogo/musica')>()), avviaBrani: musica.avvia }))
class ContestoAudioFinto { destination = 'casse'; state = 'running'; resume = vi.fn(async () => {}); close = vi.fn(async () => {}) }

vi.mock('../contenuti/catalogo', async () => {
  const { TUTTI } = await import('../test/luoghiFinti')
  return { LUOGHI: TUTTI, luogoPerSlug: (s: string) => TUTTI.find((l) => l.slug === s) }
})

function apri() {
  const router = createMemoryRouter([{ path: '/', element: <IlNostroViaggio automatico={false} /> }])
  render(
    <ApiItinerarioProvider api={apiItinerarioFinta()}><ApiGiochiProvider api={apiGiochiFinta()}><ApiAlbumProvider api={apiAlbumFinta()}>
      <RouterProvider router={router} />
    </ApiAlbumProvider></ApiGiochiProvider></ApiItinerarioProvider>,
  )
}

describe('Il nostro viaggio', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('AudioContext', ContestoAudioFinto)
    musica.avvia.mockReset(); musica.sposta.mockReset(); musica.ferma.mockReset()
    musica.avvia.mockResolvedValue({ sposta: musica.sposta, ferma: musica.ferma })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('la musica parte al primo tocco, segue le diapositive e si può togliere e rimettere', async () => {
    apri()
    await screen.findByRole('heading', { name: 'Il nostro viaggio' })
    expect(musica.avvia).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    await vi.waitFor(() => expect(musica.avvia).toHaveBeenCalledTimes(1))
    expect(musica.avvia.mock.calls[0][1]).toBe('ny-mx')
    expect(musica.avvia.mock.calls[0][5]).toBe('casse')
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    await vi.waitFor(() => expect(musica.sposta).toHaveBeenCalledWith(9000)) // 4 s + 5 s
    await userEvent.click(screen.getByRole('button', { name: 'Togli la musica' }))
    expect(musica.ferma).toHaveBeenCalled()
    expect(localStorage.getItem('viaggio-2027:musica')).toBe('no')
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    expect(musica.avvia).toHaveBeenCalledTimes(1) // in muto non riparte da sola
    await userEvent.click(screen.getByRole('button', { name: 'Metti la musica' }))
    await vi.waitFor(() => expect(musica.avvia).toHaveBeenCalledTimes(2))
  })

  it('su iPhone l\'audio si sblocca solo quando il dito si alza (click), non quando tocca; e suona anche col silenzioso', async () => {
    const sessione = { type: 'auto' }
    Object.defineProperty(navigator, 'audioSession', { configurable: true, value: sessione })
    apri()
    const avanti = await screen.findByRole('button', { name: 'Avanti' })
    fireEvent.pointerDown(avanti)
    expect(musica.avvia).not.toHaveBeenCalled()
    fireEvent.click(avanti)
    await vi.waitFor(() => expect(musica.avvia).toHaveBeenCalledTimes(1))
    expect(sessione.type).toBe('playback')
  })

  it('in muto da una volta precedente la musica non parte al tocco', async () => {
    localStorage.setItem('viaggio-2027:musica', 'no')
    apri()
    await userEvent.click(await screen.findByRole('button', { name: 'Avanti' }))
    expect(musica.avvia).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Metti la musica' })).toBeInTheDocument()
  })


  it('parte dalla prima diapositiva e un tocco a destra va avanti, a sinistra indietro', async () => {
    apri()
    expect(await screen.findByRole('heading', { name: 'Il nostro viaggio' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    expect(await screen.findByText('Abbiamo percorso')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Indietro' }))
    expect(await screen.findByRole('heading', { name: 'Il nostro viaggio' })).toBeInTheDocument()
  })

  it('le pagelle ci sono per tutti', async () => {
    apri()
    await screen.findByRole('heading', { name: 'Il nostro viaggio' })
    for (let i = 0; i < 30 && !screen.queryByText(/voto 10/); i++) await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
    expect(screen.getByText(/voto 10/)).toBeInTheDocument()
  })

  it('su un telefono che non sa registrare video lo dice, e il filmato resta guardabile', async () => {
    apri()
    await userEvent.click(await screen.findByRole('button', { name: /Salva il video/ }))
    expect(await screen.findByRole('status')).toHaveTextContent(/video non disponibile su questo telefono/)
    expect(screen.getByRole('heading', { name: 'Il nostro viaggio' })).toBeInTheDocument()
  })

  it('a video pronto chiede un tocco per condividerlo (Safari vuole il tocco subito prima)', async () => {
    video.formato = 'video/mp4'
    video.registra.mockResolvedValueOnce(new Blob(['v'], { type: 'video/mp4' }))
    const share = vi.fn(async () => {})
    Object.assign(navigator, { canShare: () => true, share })
    apri()
    await userEvent.click(await screen.findByRole('button', { name: /Salva il video/ }))
    expect(share).not.toHaveBeenCalled()
    await userEvent.click(await screen.findByRole('button', { name: /Condividi o salva il video/ }))
    expect(share).toHaveBeenCalledWith({ files: [expect.any(File)] })
    video.formato = null
  })

  it('durante la registrazione si può annullare', async () => {
    video.formato = 'video/mp4'
    let segnale: AbortSignal | undefined
    video.registra.mockImplementationOnce((_l: unknown, _i: unknown, _a: unknown, s: AbortSignal) => { segnale = s; return new Promise(() => {}) })
    apri()
    await userEvent.click(await screen.findByRole('button', { name: /Salva il video/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Annulla il video' }))
    expect(segnale?.aborted).toBe(true)
    video.formato = null
  })

  it('le foto si caricano già pronte per il video (crossorigin)', async () => {
    apri()
    await screen.findByRole('heading', { name: 'Il nostro viaggio' })
    let img: HTMLImageElement | null = null
    for (let i = 0; i < 30 && !img; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Avanti' }))
      img = document.querySelector('img')
    }
    expect(img).not.toBeNull()
    expect(img!.getAttribute('crossorigin')).toBe('anonymous')
  })
})
