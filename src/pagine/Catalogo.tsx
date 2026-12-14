import { Link, useParams } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { luoghiDi } from '../contenuti/catalogo'
import { TITOLI_SEZIONE } from '../contenuti/elenco'
import type { Luogo, Paese, Sezione } from '../contenuti/tipi'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import CartaLuogo from '../componenti/CartaLuogo'

const NOMI: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }

function gruppi(paese: Paese): [string, Luogo[]][] {
  if (paese === 'ny') return [['Da vedere', luoghiDi('ny', 'luogo')], ['Da mangiare', luoghiDi('ny', 'cibo')]]
  const tutti = luoghiDi('mx')
  return (Object.keys(TITOLI_SEZIONE) as Sezione[]).map((s) => [TITOLI_SEZIONE[s], tutti.filter((l) => l.sezione === s)])
}

/** Catalogo dei luoghi di un paese, raggruppati come negli elenchi del viaggio. */
export default function Catalogo() {
  const paese: Paese = useParams().paese === 'mx' ? 'mx' : 'ny'
  const pieni = gruppi(paese).filter(([, l]) => l.length > 0)
  const totale = pieni.reduce((n, [, l]) => n + l.length, 0)

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">{NOMI[paese]}</TitoloGradiente>
      <nav className="mt-5 inline-flex rounded-full bg-superficie p-1 ring-1 ring-white/10" aria-label="Paese">
        {(['ny', 'mx'] as const).map((p) => (
          <Link
            key={p}
            to={`/luoghi/${p}`}
            aria-current={p === paese ? 'page' : undefined}
            className={`rounded-full px-5 py-2 text-sm font-bold transition ${p === paese ? 'bg-white text-notte' : 'text-white/70'}`}
          >
            {NOMI[p]}
          </Link>
        ))}
      </nav>
      <p className="mt-3 text-xs uppercase tracking-[0.2em] text-white/50">{totale} da scoprire</p>

      {totale === 0 && <p className="mt-10 text-white/70">Le schede stanno arrivando.</p>}
      {pieni.map(([titolo, luoghi]) => (
        <section key={titolo} className="mt-10">
          <h2 className="font-titolo text-3xl uppercase tracking-wide text-arancio">{titolo}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {luoghi.map((l) => <CartaLuogo key={l.slug} luogo={l} />)}
          </div>
        </section>
      ))}
    </Pagina>
  )
}
