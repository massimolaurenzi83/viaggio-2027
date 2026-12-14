import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowLeft, Crown, Flame, Lock, Star, Vote } from 'lucide-react'
import { luogoPerSlug } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import { useApiVoti } from '../lib/ApiVotiContext'
import { useVoti } from '../lib/useVoti'
import { etichettaValore, type RigaClassifica } from '../lib/voti'
import { urlFoto } from '../lib/luogo'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Avatar from '../componenti/Avatar'

const NOMI: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }
const MEDAGLIE = ['from-arancio to-fucsia', 'from-white/80 to-white/40', 'from-arancio/70 to-arancio/30']

function VotiDi({ riga, colori }: { riga: RigaClassifica; colori: Map<string, { colore: string; avatar: string | null }> }) {
  return (
    <span className="flex -space-x-1.5">
      {riga.voti.map((v) => {
        const p = colori.get(v.nome)
        return (
          <span key={v.nome} role="img" aria-label={`${v.nome}: ${etichettaValore(v.valore)}`} title={`${v.nome}: ${etichettaValore(v.valore)}`} className="relative">
            <Avatar avatar={p?.avatar ?? null} colore={p?.colore ?? '#888888'} nome={v.nome} dimensione={22} className="ring-2 ring-notte" />
            <span aria-hidden className="absolute -bottom-1 -right-1 grid size-3.5 place-items-center rounded-full bg-notte text-[8px] font-bold">
              {v.valore === 6 ? <Flame size={9} className="text-fucsia" /> : v.valore}
            </span>
          </span>
        )
      })}
    </span>
  )
}

function Gruppo({ titolo, righe, colori }: { titolo: string; righe: RigaClassifica[]; colori: Map<string, { colore: string; avatar: string | null }> }) {
  if (!righe.length) return null
  const [primi, resto] = [righe.slice(0, 3), righe.slice(3)]
  return (
    <section aria-label={titolo} className="mt-10">
      <h2 className="font-titolo text-3xl uppercase tracking-wide text-arancio">{titolo}</h2>
      <ol className="mt-4 flex flex-col gap-3">
        {primi.map((r, i) => {
          const l = luogoPerSlug(r.slug)
          return (
            <motion.li key={r.slug} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}>
              <Link to={`/luogo/${r.slug}`} className="relative flex h-32 items-end overflow-hidden rounded-3xl bg-superficie p-4 ring-1 ring-white/10">
                {l?.foto[0] && <img src={urlFoto(l.foto[0].file, true)} alt="" className="absolute inset-0 size-full object-cover" />}
                <span className="absolute inset-0 bg-gradient-to-r from-notte via-notte/70 to-transparent" />
                <span className={`absolute left-3 top-3 grid size-9 place-items-center rounded-full bg-gradient-to-br font-titolo text-lg text-notte ${MEDAGLIE[i]}`}>
                  {i === 0 ? <Crown size={18} aria-hidden /> : i + 1}
                </span>
                <span className="relative flex-1">
                  {r.jolly.map((n) => <span key={n} className="mb-1 mr-1 inline-block rounded-full bg-turchese/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-turchese">Jolly di {n}</span>)}
                  <span className="block font-titolo text-2xl uppercase leading-none">{l?.nome ?? r.slug}</span>
                  <span className="mt-1 flex items-center gap-3 text-xs text-white/75">
                    <span className="font-bold text-white">{r.punteggio} punti</span>
                    {r.imperdibili > 0 && <span>{r.imperdibili === 1 ? '1 imperdibile' : `${r.imperdibili} imperdibili`}</span>}
                  </span>
                </span>
                <span className="relative"><VotiDi riga={r} colori={colori} /></span>
              </Link>
            </motion.li>
          )
        })}
        {resto.map((r, i) => {
          const l = luogoPerSlug(r.slug)
          return (
            <li key={r.slug}>
              <Link to={`/luogo/${r.slug}`} className="flex items-center gap-3 rounded-2xl bg-superficie p-3 ring-1 ring-white/10">
                <span className="w-6 text-center font-titolo text-lg text-white/50">{i + 4}</span>
                {l?.foto[0] && <img src={urlFoto(l.foto[0].file, true)} alt="" className="size-11 rounded-xl object-cover" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{l?.nome ?? r.slug}</span>
                  <span className="text-xs text-white/60">
                    {r.punteggio} punti{r.imperdibili > 0 && ` · ${r.imperdibili === 1 ? '1 imperdibile' : `${r.imperdibili} imperdibili`}`}
                    {r.jolly.length > 0 && ` · Jolly di ${r.jolly.join(', ')}`}
                  </span>
                </span>
                <VotiDi riga={r} colori={colori} />
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** Classifica di un paese, in tempo reale; bloccata con voto segreto finché non hanno finito tutti. */
export default function Classifica() {
  const paese: Paese = useParams().paese === 'mx' ? 'mx' : 'ny'
  const api = useApiVoti()
  const { stato, avanzamento } = useVoti()
  const [righe, setRighe] = useState<RigaClassifica[] | null>(null)
  const [errore, setErrore] = useState(false)

  const carica = useCallback(() => {
    api.classifica(paese).then((r) => { setRighe(r); setErrore(false) }, () => setErrore(true))
  }, [api, paese])
  useEffect(() => {
    carica()
    const smetti = api.ascolta(carica)
    const t = setInterval(carica, 20_000)
    return () => { smetti(); clearInterval(t) }
  }, [api, carica])

  const colori = new Map(avanzamento.map((a) => [a.nome, { colore: a.colore, avatar: a.avatar }]))
  const bloccata = stato?.votoSegreto && !stato.sbloccata[paese]
  const mancano = avanzamento.filter((a) => a[paese].votati < a[paese].totale)
  const conVoti = (righe ?? []).filter((r) => r.votanti > 0)

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Classifica</TitoloGradiente>
      <nav className="mt-5 inline-flex rounded-full bg-superficie p-1 ring-1 ring-white/10" aria-label="Paese">
        {(['ny', 'mx'] as const).map((p) => (
          <Link key={p} to={`/classifica/${p}`} aria-current={p === paese ? 'page' : undefined}
            className={`rounded-full px-5 py-2 text-sm font-bold transition ${p === paese ? 'bg-white text-notte' : 'text-white/70'}`}>
            {NOMI[p]}
          </Link>
        ))}
      </nav>

      {errore && <p role="alert" className="mt-6 text-sm text-fucsia">Non riesco ad aggiornare la classifica: controlla la connessione.</p>}

      {bloccata ? (
        <div className="mt-10 rounded-3xl bg-superficie p-6 text-center ring-1 ring-white/10">
          <Lock size={40} className="mx-auto text-arancio" aria-hidden />
          <p className="mt-3 font-titolo text-3xl uppercase">Classifica bloccata</p>
          <p className="mt-2 text-white/70">Il voto è segreto: si scopre tutto quando hanno finito tutti.</p>
          <p className="mt-4 text-sm">Mancano: {mancano.map((a) => `${a.nome} (${a[paese].votati}/${a[paese].totale})`).join(', ')}</p>
        </div>
      ) : righe && conVoti.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-superficie p-6 text-center ring-1 ring-white/10">
          <Star size={40} className="mx-auto text-arancio" aria-hidden />
          <p className="mt-3 text-white/80">Ancora nessun voto per {NOMI[paese]}.</p>
          <Link to={`/vota/${paese}`} className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-notte"><Vote size={18} aria-hidden /> Vota adesso</Link>
        </div>
      ) : righe ? (
        <>
          <Gruppo titolo="Da vedere" righe={conVoti.filter((r) => r.categoria === 'luogo')} colori={colori} />
          <Gruppo titolo="Da mangiare" righe={conVoti.filter((r) => r.categoria === 'cibo')} colori={colori} />
        </>
      ) : (
        <div className="mt-16 grid place-items-center" aria-busy="true"><span className="size-10 animate-spin rounded-full border-4 border-white/20 border-t-fucsia" /></div>
      )}
    </Pagina>
  )
}
