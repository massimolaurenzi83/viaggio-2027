import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, Lock, ShieldCheck, Vote } from 'lucide-react'
import { luogoPerSlug } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import { useSessione } from '../lib/SessioneContext'
import { useApiVoti } from '../lib/ApiVotiContext'
import { useVoti } from '../lib/useVoti'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Avatar from '../componenti/Avatar'
import SpazioAlbum from '../album/SpazioAlbum'

type LuogoAdmin = { slug: string; paese: Paese; categoria: string; attivo: boolean }

function Interruttore({ etichetta, sotto, acceso, onCambia, icona }: { etichetta: string; sotto?: string; acceso: boolean; onCambia(): void; icona?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={acceso} aria-label={etichetta} onClick={onCambia}
      className="flex w-full items-center gap-3 rounded-2xl bg-superficie p-4 text-left ring-1 ring-white/10">
      {icona}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{etichetta}</span>
        {sotto && <span className="block text-xs text-white/60">{sotto}</span>}
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${acceso ? 'bg-turchese' : 'bg-white/20'}`}>
        <span className={`absolute top-1 size-5 rounded-full bg-white transition-all ${acceso ? 'left-6' : 'left-1'}`} />
      </span>
    </button>
  )
}

/** Pannello di Ciccio: voto segreto, apertura della votazione, luoghi attivi, avanzamento di tutti. */
export default function Admin() {
  const { partecipante } = useSessione()
  const api = useApiVoti()
  const { stato, avanzamento, ricarica } = useVoti()
  const [luoghi, setLuoghi] = useState<LuogoAdmin[]>([])
  const [errore, setErrore] = useState(false)
  const admin = !!partecipante?.isAdmin

  useEffect(() => {
    if (admin) api.luoghiAdmin().then((l) => setLuoghi(l as LuogoAdmin[]), () => setErrore(true))
  }, [api, admin])

  if (!admin) {
    return (
      <Pagina>
        <Lock size={40} className="text-arancio" aria-hidden />
        <p className="mt-4 text-xl font-semibold">Solo per Ciccio, l'organizzatore del viaggio.</p>
        <Link to="/" className="mt-6 inline-block text-white/70 underline">Torna alla Home</Link>
      </Pagina>
    )
  }

  async function imposta(segreto: boolean, aperta: boolean) {
    setErrore(false)
    try { await api.impostaVoto(segreto, aperta); await ricarica() } catch { setErrore(true) }
  }
  async function attiva(l: LuogoAdmin) {
    setErrore(false)
    setLuoghi((xs) => xs.map((x) => (x.slug === l.slug ? { ...x, attivo: !l.attivo } : x)))
    try { await api.attivaLuogo(l.slug, !l.attivo) } catch {
      setErrore(true)
      setLuoghi((xs) => xs.map((x) => (x.slug === l.slug ? { ...x, attivo: l.attivo } : x)))
    }
  }

  const segreto = stato?.votoSegreto ?? false
  const aperta = stato?.votazioneAperta ?? true

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Admin</TitoloGradiente>
      {errore && <p role="alert" className="mt-4 text-sm text-fucsia">Operazione non riuscita: controlla la connessione e riprova.</p>}

      <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-arancio">Votazione</h2>
      <div className="mt-3 flex flex-col gap-2">
        <Interruttore etichetta="Voto segreto" sotto="I voti si vedono solo quando hanno finito tutti" acceso={segreto}
          onCambia={() => void imposta(!segreto, aperta)} icona={<ShieldCheck className="shrink-0 text-turchese" size={20} aria-hidden />} />
        <Interruttore etichetta="Votazione aperta" sotto="Chiusa: nessuno può votare o cambiare voto" acceso={aperta}
          onCambia={() => void imposta(segreto, !aperta)} icona={<Vote className="shrink-0 text-turchese" size={20} aria-hidden />} />
      </div>

      <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-arancio">Spazio dell'album</h2>
      <SpazioAlbum />

      <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-arancio">A che punto sono</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {avanzamento.map((a) => (
          <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-superficie p-3 ring-1 ring-white/10">
            <Avatar avatar={a.avatar} colore={a.colore} nome={a.nome} dimensione={36} />
            <span className="flex-1 font-semibold">{a.nome}</span>
            <span className="text-sm tabular-nums text-white/70">{`NY ${a.ny.votati}/${a.ny.totale} · MX ${a.mx.votati}/${a.mx.totale}`}</span>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-arancio">Luoghi in votazione</h2>
      <p className="mt-1 text-xs text-white/50">Un luogo spento sparisce dal voto e dalla classifica (i voti restano salvati).</p>
      <div className="mt-3 flex flex-col gap-2">
        {luoghi.map((l) => (
          <Interruttore key={l.slug} etichetta={luogoPerSlug(l.slug)?.nome ?? l.slug} sotto={`${l.paese === 'ny' ? 'New York' : 'Messico'} · ${l.categoria === 'cibo' ? 'da mangiare' : 'da vedere'}`}
            acceso={l.attivo} onCambia={() => void attiva(l)} />
        ))}
      </div>
    </Pagina>
  )
}
