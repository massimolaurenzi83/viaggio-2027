import { useState } from 'react'
import { Play } from 'lucide-react'
import type { Video } from '../contenuti/tipi'

/** Anteprima del video con pulsante play: il lettore YouTube si carica solo al tocco (più leggero e senza riquadri vuoti). */
export default function VideoYoutube({ video }: { video: Video }) {
  const [attivo, setAttivo] = useState(false)
  if (attivo) {
    return (
      <iframe
        title={video.titolo}
        src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        className="aspect-video w-full rounded-2xl bg-superficie"
      />
    )
  }
  return (
    <button
      type="button"
      aria-label={`Guarda: ${video.titolo}`}
      onClick={() => setAttivo(true)}
      className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-superficie text-left ring-1 ring-white/10"
    >
      <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      <span className="absolute inset-0 bg-gradient-to-t from-notte/90 via-notte/20 to-transparent" />
      <span className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-fucsia text-notte shadow-[0_0_40px_rgba(255,79,160,0.6)] transition group-active:scale-90">
        <Play className="ml-1 fill-current" aria-hidden />
      </span>
      <span className="absolute inset-x-0 bottom-0 p-4 text-sm font-semibold leading-snug">{video.titolo}</span>
    </button>
  )
}
