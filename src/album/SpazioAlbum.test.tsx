import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ApiAlbumProvider } from '../lib/ApiAlbumContext'
import { apiAlbumFinta } from '../test/apiAlbumFinta'
import SpazioAlbum from './SpazioAlbum'

const monta = (byte: number) => render(<ApiAlbumProvider api={apiAlbumFinta({ spazio: vi.fn(async () => byte) })}><SpazioAlbum /></ApiAlbumProvider>)

describe('spazio dell\'album (admin)', () => {
  it('mostra quanto è usato su 1 GB', async () => {
    monta(250_000_000)
    expect(await screen.findByText('250 MB su 1 GB (25%)')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('oltre l\'80% avvisa', async () => {
    monta(850_000_000)
    expect(await screen.findByRole('alert')).toHaveTextContent(/quasi pieno/)
  })
})
