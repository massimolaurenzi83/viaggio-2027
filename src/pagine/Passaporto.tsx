import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Trophy } from 'lucide-react'
import { luoghiDi, luogoPerSlug } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import { useGiochi } from '../lib/ApiGiochiContext'
import { useItinerario } from '../lib/useItinerario'
import { useSessione } from '../lib/SessioneContext'
import { traguardi } from '../giochi/regole'
import Timbro from '../giochi/Timbro'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'

const NOMI: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }

/** Il passaporto: una pagina per paese con i timbri dei luoghi dell'itinerario, i traguardi e quelli degli altri. */
export default function Passaporto() {
  const io = useSessione().partecipante
  const { stato, pronto, errore } = useGiochi()
  const { voci } = useItinerario()
  const [paese, setPaese] = useState<Paese>('ny')
  const [chi, setChi] = useState<string | undefined>(io?.id)
  const visti = useRef(new Set<string>())
  const persona = stato.punteggi.find((p) => p.id === chi) ?? stato.punteggi.find((p) => p.id === io?.id)
  const timbri = stato.timbri.filter((t) => t.partecipante === persona?.id)

  const slugs = useMemo(() => {
    const daItinerario = voci.filter((v) => v.paese === paese).map((v) => v.slug)
    const base = daItinerario.length ? daItinerario : luoghiDi(paese).map((l) => l.slug)
    const extra = timbri.map((t) => t.slug).filter((s) => luogoPerSlug(s)?.paese === paese)
    return [...new Set([...base, ...extra])]
  }, [voci, paese, timbri])

  const tr = traguardi(timbri.map((t) => t.slug))
  const fatti = slugs.filter((s) => timbri.some((t) => t.slug === s)).length

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Passaporto</TitoloGradiente>

      <div role="radiogroup" aria-label="Di chi" className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {[...stato.punteggi].sort((a, b) => Number(b.id === io?.id) - Number(a.id === io?.id)).map((p) => (
          <button key={p.id} type="button" role="radio" aria-checked={p.id === persona?.id} onClick={() => setChi(p.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ring-1 ${p.id === persona?.id ? 'text-notte' : 'ring-white/20'}`}
            style={p.id === persona?.id ? { background: p.colore } : undefined}>
            {p.id === io?.id ? 'Io' : p.nome}
          </button>
        ))}
      </div>

      <div role="tablist" aria-label="Paese" className="mt-4 grid grid-cols-2 gap-2 rounded-full bg-superficie p-1">
        {(['ny', 'mx'] as Paese[]).map((p) => (
          <button key={p} type="button" role="tab" aria-selected={paese === p} onClick={() => setPaese(p)}
            className={`rounded-full py-2 font-bold ${paese === p ? 'bg-white text-notte' : 'text-white/60'}`}>{NOMI[p]}</button>
        ))}
      </div>

      {errore && <p role="alert" className="mt-4 text-sm text-fucsia">Passaporto non disponibile: controlla la rete.</p>}
      {pronto && persona && (
        <>
          <p className="mt-4 text-sm text-white/60">{fatti} {fatti === 1 ? 'timbro' : 'timbri'} su {slugs.length} · {NOMI[paese]}</p>
          <section aria-label={`Timbri ${NOMI[paese]}`}
            className="mt-3 grid grid-cols-3 gap-4 rounded-3xl bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.06),transparent_60%)] p-4 ring-1 ring-white/10">
            {slugs.map((s) => {
              const t = timbri.find((x) => x.slug === s)
              const nuovo = !!t && Date.now() - new Date(t.il).getTime() < 60_000 && !visti.current.has(s)
              if (t) visti.current.add(s)
              return (
                <Link key={s} to={`/luogo/${s}`} aria-label={luogoPerSlug(s)?.nome ?? s}>
                  <Timbro nome={luogoPerSlug(s)?.nome ?? s} colore={persona.colore} data={t?.il} vicino={t?.vicino} nuovo={nuovo} />
                </Link>
              )
            })}
          </section>

          <section aria-label="Traguardi" className="mt-8">
            <h2 className="flex items-center gap-2 font-titolo text-2xl uppercase text-arancio"><Trophy size={20} aria-hidden /> Traguardi</h2>
            <ul className="mt-3 space-y-2">
              {tr.map((x) => (
                <li key={x.id} className={`rounded-2xl bg-superficie p-3 ring-1 ${x.fatto ? 'ring-arancio/60' : 'ring-white/10'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{x.fatto ? '🏅 ' : ''}{x.nome}</span>
                    <span className="text-xs text-white/60">{x.progresso}/{x.totale}</span>
                  </div>
                  <p className="text-xs text-white/55">{x.descrizione}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-gradient-to-r from-fucsia to-arancio" style={{ width: `${(x.progresso / x.totale) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </Pagina>
  )
}
