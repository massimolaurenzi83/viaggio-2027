import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiGiochiProvider } from '../lib/ApiGiochiContext'
import { apiGiochiFinta, ID } from '../test/apiGiochiFinta'
import SfidaFoto from './SfidaFoto'

vi.mock('../lib/SessioneContext', () => ({ usePartecipanteOpzionale: () => ({ id: 'id-aurora', nome: 'Aurora', colore: '#FF2E88' }) }))
const FOTO = [
  { id: 's-b', partecipante: ID.Biagio, slug: 'chichen-itza', foto: 'chichen-itza/b.jpg', il: '2027-08-22T15:00:00Z', cuori: [ID.Aurora] },
  { id: 's-a', partecipante: ID.Aurora, slug: 'chichen-itza', foto: 'chichen-itza/a.jpg', il: '2027-08-22T15:01:00Z', cuori: [] },
]

describe('Sfida fotografica', () => {
  it('mostra la sfida, le foto con i cuori; il cuore si mette solo alle foto degli altri', async () => {
    const api = apiGiochiFinta({ sfide: FOTO })
    render(<ApiGiochiProvider api={api}><SfidaFoto slug="chichen-itza" /></ApiGiochiProvider>)
    expect(await screen.findByText(/battete le mani davanti alla scalinata/)).toBeInTheDocument()
    const biagio = await screen.findByRole('figure', { name: 'Foto di Biagio' })
    expect(await within(biagio).findByRole('img')).toHaveAttribute('src', 'https://firmato/chichen-itza/b.jpg')
    await userEvent.click(within(biagio).getByRole('button', { name: 'Togli il cuore alla foto di Biagio' }))
    expect(api.cuoreSfida).toHaveBeenCalledWith('s-b')
    expect(within(screen.getByRole('figure', { name: 'Foto di Aurora' })).queryByRole('button', { name: /cuore/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cambia la tua foto' })).toBeInTheDocument()
  })

  it('carica la foto scattata', async () => {
    const api = apiGiochiFinta()
    render(<ApiGiochiProvider api={api}><SfidaFoto slug="chichen-itza" /></ApiGiochiProvider>)
    const file = new File(['x'], 'foto.jpg', { type: 'image/jpeg' })
    await userEvent.upload(await screen.findByLabelText('Scatta la foto della sfida'), file)
    expect(api.inviaSfida).toHaveBeenCalledWith('chichen-itza', expect.any(Blob), undefined)
    expect(await screen.findByText(/\+15 punti/)).toBeInTheDocument()
  })

  it('file non immagine: rifiutato con un messaggio', async () => {
    const api = apiGiochiFinta()
    render(<ApiGiochiProvider api={api}><SfidaFoto slug="chichen-itza" /></ApiGiochiProvider>)
    await userEvent.upload(await screen.findByLabelText('Scatta la foto della sfida'), new File(['x'], 'a.pdf', { type: 'application/pdf' }), { applyAccept: false })
    expect(await screen.findByRole('alert')).toHaveTextContent(/foto/)
    expect(api.inviaSfida).not.toHaveBeenCalled()
  })
})
