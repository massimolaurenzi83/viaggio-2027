import { describe, expect, it, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import MappaGiorno from './MappaGiorno'

const marcatori: { punto: unknown; titolo: string; html: string }[] = []
const linee: unknown[] = []
vi.mock('leaflet/dist/leaflet.css', () => ({}))
vi.mock('leaflet', () => {
  const catena = () => ({ addTo: () => catena(), on: () => {} })
  return {
    default: {
      map: () => ({ fitBounds: vi.fn(), remove: vi.fn() }),
      tileLayer: () => ({ addTo: () => ({ on: vi.fn() }) }),
      divIcon: (o: { html: string }) => o,
      marker: (punto: unknown, o: { title: string; icon: { html: string } }) => { marcatori.push({ punto, titolo: o.title, html: o.icon.html }); return catena() },
      polyline: (punti: unknown) => { linee.push(punti); return catena() },
      latLngBounds: () => ({ pad: () => ({}) }),
    },
  }
})

describe('MappaGiorno', () => {
  it('mette i segnaposti numerati nell\'ordine delle tappe e una linea che le unisce', async () => {
    render(<MappaGiorno luoghi={[
      { slug: 'a', nome: 'MoMA', posizione: { lat: 40.76, lng: -73.97 } },
      { slug: 'b', nome: 'Central Park', posizione: { lat: 40.78, lng: -73.96 } },
    ]} />)
    await waitFor(() => expect(marcatori).toHaveLength(2))
    expect(marcatori.map((m) => [m.titolo, m.html])).toEqual([['MoMA', '<span>1</span>'], ['Central Park', '<span>2</span>']])
    expect(linee).toEqual([[[40.76, -73.97], [40.78, -73.96]]])
  })
})
