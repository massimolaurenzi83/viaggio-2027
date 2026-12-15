import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Clapperboard, MapPin, Music } from 'lucide-react'
import { useApiVoti } from '../lib/ApiVotiContext'
import { consiglioPerId } from '../contenuti/consigli'
import { LUOGHI } from '../contenuti/catalogo'

/** Riquadro della Home: l'ultimo consiglio del venerdì arrivato (anche per chi ha le notifiche spente). */
export default function ConsiglioSettimana() {
  const api = useApiVoti()
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    api.mioConsiglio().then((u) => { if (vivo) setUrl(u) }).catch(() => {})
    return () => { vivo = false }
  }, [api])
  if (!url) return null

  const [, tipo, id] = url.split('/')
  const consiglio = tipo === 'consiglio' ? consiglioPerId(id) : undefined
  const luogo = tipo === 'luogo' ? LUOGHI.find((l) => l.slug === id) : undefined
  const titolo = consiglio?.titolo ?? luogo?.nome
  if (!titolo) return null
  const Icona = luogo ? MapPin : consiglio?.genere === 'film' ? Clapperboard : Music
  const sotto = luogo ? 'Il luogo della settimana' : consiglio?.genere === 'film' ? 'Il film del weekend' : 'La musica della settimana'

  return (
    <Link to={url} className="mt-4 flex items-center gap-4 rounded-3xl bg-gradient-to-r from-arancio/25 to-fucsia/20 p-5 ring-1 ring-arancio/40">
      <Icona size={30} className="shrink-0 text-arancio" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold uppercase tracking-[0.2em] text-arancio">Il consiglio della settimana</span>
        <span className="block font-titolo text-2xl uppercase leading-tight">{titolo}</span>
        <span className="text-sm text-white/70">{sotto}</span>
      </span>
      <ArrowRight size={20} aria-hidden />
    </Link>
  )
}
