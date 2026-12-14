import type { Etichetta } from '../contenuti/tipi'
import { ETICHETTE } from '../lib/luogo'

const TONI = {
  turchese: 'bg-turchese/15 text-turchese ring-turchese/40',
  arancio: 'bg-arancio/15 text-arancio ring-arancio/40',
  fucsia: 'bg-fucsia/15 text-fucsia ring-fucsia/40',
}

/** Etichette di stagione e avvertenze (es. "In stagione ad agosto"). */
export default function Etichette({ lista, className = '' }: { lista: Etichetta[]; className?: string }) {
  if (!lista.length) return null
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      {lista.map((e) => (
        <li key={e} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ring-1 ${TONI[ETICHETTE[e].tono]}`}>
          {ETICHETTE[e].testo}
        </li>
      ))}
    </ul>
  )
}
