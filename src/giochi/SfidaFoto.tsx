import { useEffect, useState } from 'react'
import { Camera, Heart } from 'lucide-react'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { usePartecipanteOpzionale } from '../lib/SessioneContext'
import { giochiPer } from './contenuti'
import { PUNTI } from './regole'

/** Riduce la foto a 1600 px sul lato lungo, JPEG ~85% (se il browser non può, la manda com'è). */
async function riduci(f: File): Promise<Blob> {
  try {
    const img = await createImageBitmap(f)
    const k = Math.min(1, 1600 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/jpeg', 0.85))
  } catch {
    return f
  }
}

function FotoFirmata({ percorso, alt }: { percorso: string; alt: string }) {
  const api = useApiGiochi()
  const [src, setSrc] = useState<string>()
  useEffect(() => { void api.linkFoto(percorso).then(setSrc).catch(() => {}) }, [api, percorso])
  return src ? <img src={src} alt={alt} className="aspect-square w-full rounded-2xl object-cover" /> : <div className="aspect-square w-full animate-pulse rounded-2xl bg-white/5" />
}

/** Sfida fotografica del luogo: ognuno carica la sua foto, gli altri mettono il cuore. */
export default function SfidaFoto({ slug }: { slug: string }) {
  const g = giochiPer(slug)
  const api = useApiGiochi()
  const { stato, ricarica } = useGiochi()
  const io = usePartecipanteOpzionale()
  const [stato2, setStato2] = useState<'fermo' | 'invio' | 'fatto'>('fermo')
  const [errore, setErrore] = useState<string | null>(null)
  if (!g?.sfida || !io) return null
  const foto = stato.sfide.filter((s) => s.slug === slug).sort((a, b) => b.cuori.length - a.cuori.length)
  const nome = (id: string) => stato.punteggi.find((p) => p.id === id)?.nome ?? '?'
  const mia = foto.find((f) => f.partecipante === io.id)

  async function carica(f: File | undefined) {
    if (!f) return
    if (!f.type.startsWith('image/')) { setErrore('Serve una foto (JPG, PNG o HEIC).'); return }
    setErrore(null); setStato2('invio')
    try {
      await api.inviaSfida(slug, await riduci(f))
      setStato2('fatto'); void ricarica()
    } catch {
      setStato2('fermo'); setErrore('Foto non inviata: serve la rete. Riprova.')
    }
  }

  return (
    <section aria-label="Sfida fotografica" className="mt-8 rounded-3xl bg-superficie p-5 ring-1 ring-white/10">
      <h2 className="flex items-center gap-2 font-titolo text-2xl uppercase text-fucsia"><Camera size={22} aria-hidden /> Sfida foto</h2>
      <p className="mt-2 text-white/85">{g.sfida}</p>
      <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia to-arancio py-3 font-extrabold text-notte"
        role="button" aria-label={mia ? 'Cambia la tua foto' : undefined}>
        <Camera size={18} aria-hidden /> {stato2 === 'invio' ? 'Invio…' : mia ? 'Cambia la tua foto' : 'Scatta la foto'}
        <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Scatta la foto della sfida"
          disabled={stato2 === 'invio'} onChange={(e) => void carica(e.target.files?.[0])} />
      </label>
      {stato2 === 'fatto' && <p className="mt-2 text-center font-bold text-arancio">Foto inviata! +{PUNTI.sfida} punti</p>}
      {errore && <p role="alert" className="mt-2 text-sm text-fucsia">{errore}</p>}
      {foto.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {foto.map((f) => {
            const mioCuore = f.cuori.includes(io.id)
            return (
              <figure key={f.id} aria-label={`Foto di ${nome(f.partecipante)}`} className="relative">
                <FotoFirmata percorso={f.foto} alt={`Sfida di ${nome(f.partecipante)}`} />
                <figcaption className="mt-1 flex items-center justify-between text-xs">
                  <span className="font-bold">{nome(f.partecipante)}</span>
                  {f.partecipante === io.id ? <span className="flex items-center gap-1 text-white/60"><Heart size={14} aria-hidden /> {f.cuori.length}</span> : (
                    <button type="button" onClick={() => void api.cuoreSfida(f.id).then(ricarica).catch(() => {})}
                      aria-label={`${mioCuore ? 'Togli il cuore alla' : 'Metti il cuore alla'} foto di ${nome(f.partecipante)}`}
                      className={`flex items-center gap-1 ${mioCuore ? 'text-fucsia' : 'text-white/60'}`}>
                      <Heart size={14} fill={mioCuore ? 'currentColor' : 'none'} aria-hidden /> {f.cuori.length}
                    </button>
                  )}
                </figcaption>
              </figure>
            )
          })}
        </div>
      )}
    </section>
  )
}
