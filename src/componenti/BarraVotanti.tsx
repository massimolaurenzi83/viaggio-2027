import { useState } from 'react'
import type { Paese } from '../contenuti/tipi'
import type { Avanzamento } from '../lib/voti'
import Avatar from './Avatar'

/** I 5 viaggiatori con un anello che si riempie man mano che votano; un tocco dice a che punto sono. */
export default function BarraVotanti({ avanzamento, paese }: { avanzamento: Avanzamento[]; paese: Paese }) {
  const [scelto, setScelto] = useState<string | null>(null)
  const persona = avanzamento.find((a) => a.id === scelto)
  return (
    <div>
      <ul className="flex justify-center gap-2.5">
        {avanzamento.map((a) => {
          const { votati, totale } = a[paese]
          const quota = totale ? votati / totale : 0
          const finito = totale > 0 && votati >= totale
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setScelto(scelto === a.id ? null : a.id)}
                className="relative grid size-11 place-items-center rounded-full"
                style={{ background: `conic-gradient(${a.colore} ${quota * 360}deg, rgba(255,255,255,0.12) 0deg)` }}
                aria-label={`${a.nome}: ${votati} su ${totale}`}
              >
                <Avatar avatar={a.avatar} colore={a.colore} nome={a.nome} dimensione={36} className="ring-2 ring-notte" />
                {finito && <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-turchese ring-2 ring-notte" aria-hidden />}
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-1.5 h-4 text-center text-xs text-white/60" aria-live="polite">
        {persona ? `${persona.nome} ha votato ${persona[paese].votati}/${persona[paese].totale}` : ''}
      </p>
    </div>
  )
}
