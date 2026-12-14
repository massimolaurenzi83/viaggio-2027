import { useState } from 'react'
import type { Foto } from '../contenuti/tipi'
import { urlFoto } from '../lib/luogo'

/** Galleria a tutto schermo con scorrimento orizzontale e credito su ogni foto. */
export default function Galleria({ foto }: { foto: Foto[] }) {
  const [attiva, setAttiva] = useState(0)
  return (
    <div className="relative h-[62vh] min-h-80 w-full">
      <div
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        onScroll={(e) => setAttiva(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {foto.map((f, i) => (
          <figure key={f.file} className="relative h-full w-full shrink-0 snap-center">
            <img src={urlFoto(f.file)} alt="" className="size-full object-cover" loading={i === 0 ? 'eager' : 'lazy'} />
            <figcaption className="absolute bottom-24 right-3 max-w-[70%] text-right">
              <a
                href={f.fonte}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-notte/60 px-2 py-0.5 text-[10px] text-white/80 backdrop-blur"
              >
                Foto: {f.autore} · {f.licenza}
              </a>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-notte via-transparent to-notte/50" />
      {foto.length > 1 && (
        <div className="absolute right-4 top-[max(1.6rem,calc(env(safe-area-inset-top)+0.6rem))] flex gap-1.5 rounded-full bg-notte/50 px-2.5 py-2 backdrop-blur" aria-hidden>
          {foto.map((f, i) => (
            <span key={f.file} className={`h-1.5 rounded-full transition-all ${i === attiva ? 'w-6 bg-white' : 'w-1.5 bg-white/40'}`} />
          ))}
        </div>
      )}
    </div>
  )
}
