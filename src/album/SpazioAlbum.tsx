import { useEffect, useState } from 'react'
import { HardDrive } from 'lucide-react'
import { useApiAlbum } from '../lib/ApiAlbumContext'

const LIMITE = 1_000_000_000

/** Pannello admin: spazio usato dalle foto su Supabase (1 GB nel piano gratuito), avviso all'80%. */
export default function SpazioAlbum() {
  const api = useApiAlbum()
  const [byte, setByte] = useState<number | null>(null)
  useEffect(() => { void Promise.resolve().then(() => api.spazio()).then(setByte).catch(() => {}) }, [api])
  if (byte === null) return null
  const perc = Math.round((byte / LIMITE) * 100)
  return (
    <div className="mt-3 rounded-2xl bg-superficie p-3 ring-1 ring-white/10">
      <p className="flex items-center gap-2 text-sm"><HardDrive size={16} className="text-turchese" aria-hidden /> {`${Math.round(byte / 1_000_000)} MB su 1 GB (${perc}%)`}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className={`h-full ${perc >= 80 ? 'bg-fucsia' : 'bg-turchese'}`} style={{ width: `${Math.min(100, perc)}%` }} /></div>
      {perc >= 80 && <p role="alert" className="mt-2 text-sm text-fucsia">Album quasi pieno: gli originali sono comunque sull'HP. Valuta di togliere i doppioni o passare al piano a pagamento.</p>}
    </div>
  )
}
