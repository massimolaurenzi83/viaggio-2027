import { useEffect, useRef, useState } from 'react'
import { MapPinOff } from 'lucide-react'
import type { Luogo } from '../contenuti/tipi'

/**
 * Mappa del giorno (Leaflet + OpenStreetMap): segnaposti numerati nell'ordine delle tappe e una linea che le unisce.
 * Leaflet si carica solo quando la mappa entra nello schermo; senza rete compare un avviso al posto delle tessere.
 */
export default function MappaGiorno({ luoghi }: { luoghi: Pick<Luogo, 'slug' | 'nome' | 'posizione'>[] }) {
  const contenitore = useRef<HTMLDivElement>(null)
  const [visibile, setVisibile] = useState(typeof IntersectionObserver === 'undefined')
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && navigator.onLine === false)

  useEffect(() => {
    if (visibile || !contenitore.current) return
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setVisibile(true) }, { rootMargin: '200px' })
    o.observe(contenitore.current)
    return () => o.disconnect()
  }, [visibile])

  const chiave = luoghi.map((l) => l.slug).join(',')
  useEffect(() => {
    if (!visibile || !contenitore.current || !luoghi.length) return
    let mappa: import('leaflet').Map | undefined
    let annullato = false
    void Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([{ default: L }]) => {
      if (annullato || !contenitore.current) return
      mappa = L.map(contenitore.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false })
      const tessere = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mappa)
      tessere.on('tileerror', () => { if (!navigator.onLine) setOffline(true) })
      const punti = luoghi.map((l) => [l.posizione.lat, l.posizione.lng] as [number, number])
      luoghi.forEach((l, i) => {
        L.marker(punti[i], {
          title: l.nome,
          icon: L.divIcon({ className: 'segnaposto-giorno', html: `<span>${i + 1}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }),
        }).addTo(mappa!)
      })
      if (punti.length > 1) L.polyline(punti, { color: '#FF4FA0', weight: 3, dashArray: '6 8', opacity: 0.9 }).addTo(mappa)
      mappa.fitBounds(L.latLngBounds(punti).pad(0.25), { maxZoom: 15 })
    })
    return () => { annullato = true; mappa?.remove() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibile, chiave])

  return (
    <div className="relative mt-6 h-56 overflow-hidden rounded-3xl bg-superficie ring-1 ring-white/10">
      <div ref={contenitore} data-testid="mappa" className="mappa-scura size-full" aria-label={`Mappa delle tappe: ${luoghi.map((l) => l.nome).join(', ')}`} role="img" />
      {offline && (
        <p className="absolute inset-0 z-[500] grid place-items-center bg-superficie/90 text-sm text-white/70">
          <span className="flex items-center gap-2"><MapPinOff size={18} aria-hidden /> Mappa non disponibile offline</span>
        </p>
      )}
    </div>
  )
}
