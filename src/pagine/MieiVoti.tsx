import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Flame, Lock, Sparkles, Star, X } from 'lucide-react'
import { LUOGHI } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import { useApiVoti } from '../lib/ApiVotiContext'
import { useVoti } from '../lib/useVoti'
import { etichettaValore, mazzo, type RigaClassifica, type Valore } from '../lib/voti'
import { urlFoto } from '../lib/luogo'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'

const NOMI: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }
const VALORI: Valore[] = [0, 1, 2, 3, 4, 5, 6]

/** Rivedere e cambiare i propri voti, mettere il jolly e (se il voto non è segreto) vedere quelli degli altri. */
export default function MieiVoti() {
  const paese: Paese = useParams().paese === 'mx' ? 'mx' : 'ny'
  const api = useApiVoti()
  const { voti, jolly, stato, disattivati, vota, ricarica } = useVoti()
  const [altri, setAltri] = useState<Map<string, RigaClassifica['voti']>>(new Map())
  const [messaggio, setMessaggio] = useState<string | null>(null)
  const segreto = stato ? stato.votoSegreto && !stato.sbloccata[paese] : true
  const chiusa = stato ? !stato.votazioneAperta : false

  useEffect(() => {
    if (segreto) return
    api.classifica(paese).then((r) => setAltri(new Map(r.map((x) => [x.slug, x.voti]))), () => {})
  }, [api, paese, segreto, voti])

  async function cambia(slug: string, v: Valore) {
    setMessaggio(null)
    try { await vota(slug, v) } catch { setMessaggio('Voto non registrato: controlla la connessione (o la votazione è chiusa).') }
  }
  async function jollySu(slug: string) {
    setMessaggio(null)
    try { await api.usaJolly(slug); await ricarica() } catch { setMessaggio('Jolly non registrato: riprova.') }
  }

  const lista = mazzo(LUOGHI, paese, new Map(), false, disattivati)
  const mio = jolly[paese]

  return (
    <Pagina>
      <Link to={`/vota/${paese}`} className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Torna al voto</Link>
      <TitoloGradiente className="mt-4 text-5xl">I miei voti</TitoloGradiente>
      <nav className="mt-5 inline-flex rounded-full bg-superficie p-1 ring-1 ring-white/10" aria-label="Paese">
        {(['ny', 'mx'] as const).map((p) => (
          <Link key={p} to={`/miei-voti/${p}`} aria-current={p === paese ? 'page' : undefined}
            className={`rounded-full px-5 py-2 text-sm font-bold transition ${p === paese ? 'bg-white text-notte' : 'text-white/70'}`}>
            {NOMI[p]}
          </Link>
        ))}
      </nav>
      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-turchese/10 p-3 text-sm text-white/80 ring-1 ring-turchese/30">
        <Sparkles size={16} className="mt-0.5 shrink-0 text-turchese" aria-hidden />
        Il jolly fa entrare un luogo nel viaggio comunque vada il voto. Ne hai uno per {NOMI[paese]}.
      </p>
      {stato && segreto && <p className="mt-3 flex items-center gap-2 text-sm text-arancio"><Lock size={15} aria-hidden /> Voto segreto: vedrai i voti degli altri quando avranno finito tutti.</p>}
      {chiusa && <p className="mt-3 text-sm text-arancio">La votazione è chiusa: i voti non si possono più cambiare.</p>}
      {messaggio && <p role="alert" className="mt-3 text-sm text-fucsia">{messaggio}</p>}

      <ul className="mt-6 flex flex-col gap-3">
        {lista.map((l) => {
          const v = voti.get(l.slug)
          const loro = (altri.get(l.slug) ?? []).filter((x) => x)
          return (
            <li key={l.slug} role="group" aria-label={l.nome} className="rounded-3xl bg-superficie p-3 ring-1 ring-white/10">
              <div className="flex items-center gap-3">
                {l.foto[0] && <img src={urlFoto(l.foto[0].file, true)} alt="" className="size-14 rounded-2xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <Link to={`/luogo/${l.slug}`} className="block truncate font-semibold">{l.nome}</Link>
                  <p className="text-xs text-white/60">{v === undefined ? 'Non ancora votato' : etichettaValore(v)}</p>
                </div>
                <button
                  type="button"
                  disabled={chiusa}
                  onClick={() => void (mio === l.slug ? api.togliJolly(paese).then(ricarica, () => setMessaggio('Jolly non tolto: controlla la connessione e riprova.')) : jollySu(l.slug))}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${mio === l.slug ? 'bg-turchese text-notte' : 'bg-notte text-white/60 ring-1 ring-white/15'}`}
                >
                  {mio === l.slug ? 'Il tuo jolly' : 'Usa il jolly'}
                </button>
              </div>
              <div role="radiogroup" aria-label={`Voto per ${l.nome}`} className="mt-3 grid grid-cols-7 gap-1">
                {VALORI.map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={v === n}
                    aria-label={etichettaValore(n)}
                    disabled={chiusa}
                    onClick={() => void cambia(l.slug, n)}
                    className={`grid h-10 place-items-center rounded-xl text-xs font-bold transition active:scale-90 ${
                      v === n ? (n === 6 ? 'bg-fucsia text-notte' : n === 0 ? 'bg-white text-notte' : 'bg-arancio text-notte') : 'bg-notte text-white/60'
                    }`}
                  >
                    {n === 0 ? <X size={16} aria-hidden /> : n === 6 ? <Flame size={16} aria-hidden /> : <span className="flex items-center gap-0.5">{n}<Star size={10} className="fill-current" aria-hidden /></span>}
                  </button>
                ))}
              </div>
              {!segreto && loro.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-white/60">
                  {loro.map((x) => <li key={x.nome} className="rounded-full bg-notte px-2 py-0.5">{x.nome}: {etichettaValore(x.valore)}</li>)}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </Pagina>
  )
}
