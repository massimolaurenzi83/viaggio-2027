import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ExternalLink, Music, Plus, X } from 'lucide-react'
import type { Paese } from '../contenuti/tipi'
import { luogoPerSlug } from '../contenuti/catalogo'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { useItinerario } from '../lib/useItinerario'
import { useSessione } from '../lib/SessioneContext'
import { dataDelGiorno, etichettaData, GIORNI } from '../lib/itinerario'
import { giochiPer, linkSpotify } from '../giochi/contenuti'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'
import { avvisaRete } from '../lib/avvisoRete'

const NOMI: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }

function Proponi({ onAggiungi }: { onAggiungi(b: { titolo: string; artista: string; perche: string }): Promise<void> }) {
  const [aperto, setAperto] = useState(false)
  const [b, setB] = useState({ titolo: '', artista: '', perche: '' })
  if (!aperto) return <button type="button" onClick={() => setAperto(true)} className="mt-3 flex items-center gap-1 text-sm font-bold text-turchese"><Plus size={16} aria-hidden /> Proponi un brano</button>
  async function invia(e: FormEvent) {
    e.preventDefault()
    if (!b.titolo.trim() || !b.artista.trim()) return
    await onAggiungi({ titolo: b.titolo.trim(), artista: b.artista.trim(), perche: b.perche.trim() })
    setB({ titolo: '', artista: '', perche: '' }); setAperto(false)
  }
  const campo = 'w-full rounded-xl bg-notte/70 px-3 py-2 ring-1 ring-white/15'
  return (
    <form onSubmit={(e) => void invia(e)} className="mt-3 grid gap-2">
      <label className="text-xs text-white/60">Titolo<input className={campo} value={b.titolo} onChange={(e) => setB({ ...b, titolo: e.target.value })} maxLength={120} /></label>
      <label className="text-xs text-white/60">Artista<input className={campo} value={b.artista} onChange={(e) => setB({ ...b, artista: e.target.value })} maxLength={120} /></label>
      <label className="text-xs text-white/60">Perché (facoltativo)<input className={campo} value={b.perche} onChange={(e) => setB({ ...b, perche: e.target.value })} maxLength={300} /></label>
      <button type="submit" className="rounded-full bg-white py-2 font-bold text-notte">Aggiungi</button>
    </form>
  )
}

function LinkPlaylist({ paese, giorno, attuale }: { paese: Paese; giorno: number; attuale?: string }) {
  const api = useApiGiochi()
  const { ricarica } = useGiochi()
  const [link, setLink] = useState(attuale ?? '')
  const [errore, setErrore] = useState(false)
  return (
    <div className="mt-3 flex gap-2">
      <input aria-label={`Link della playlist Spotify del giorno ${giorno}`} placeholder="https://open.spotify.com/playlist/…" value={link}
        onChange={(e) => setLink(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-notte/70 px-3 py-2 text-sm ring-1 ring-white/15" />
      <button type="button" onClick={() => void api.impostaPlaylist(paese, giorno, link.trim() || null).then(() => { setErrore(false); return ricarica() }).catch(() => setErrore(true))}
        className="rounded-xl bg-white/10 px-3 text-sm font-bold">Salva il link</button>
      {errore && <p role="alert" className="text-xs text-fucsia">Serve un link di Spotify</p>}
    </div>
  )
}

/** Colonna sonora giorno per giorno: brani legati ai luoghi, proposte di tutti, playlist di Spotify del giorno. */
export default function ColonnaSonora() {
  const paese = (useParams().paese === 'mx' ? 'mx' : 'ny') as Paese
  const io = useSessione().partecipante
  const api = useApiGiochi()
  const { stato, ricarica } = useGiochi()
  const { voci, impostazioni } = useItinerario()
  const nome = (id: string) => stato.punteggi.find((p) => p.id === id)?.nome ?? '?'
  const giorni = Array.from({ length: GIORNI[paese] }, (_, i) => i + 1)

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Colonna sonora</TitoloGradiente>
      <div className="mt-3 flex gap-2">
        {(['ny', 'mx'] as Paese[]).map((p) => (
          <Link key={p} to={`/colonna-sonora/${p}`} className={`rounded-full px-4 py-1.5 text-sm font-bold ${p === paese ? 'bg-white text-notte' : 'ring-1 ring-white/20'}`}>{NOMI[p]}</Link>
        ))}
      </div>
      <p className="mt-3 text-sm text-white/60">I brani si aprono su Spotify. Ciccio crea la playlist di ogni giorno e incolla qui il link.</p>
      {giorni.map((g) => {
        const slugs = [...new Set(voci.filter((v) => v.paese === paese && v.giorno === g).map((v) => v.slug))]
        const daLuoghi = slugs.flatMap((s) => (giochiPer(s)?.brani ?? []).map((b) => ({ ...b, luogo: luogoPerSlug(s)?.nome ?? s })))
        const proposte = stato.brani.filter((b) => b.paese === paese && b.giorno === g)
        const playlist = stato.playlist.find((p) => p.paese === paese && p.giorno === g)
        const data = impostazioni ? ` · ${etichettaData(dataDelGiorno(impostazioni, paese, g))}` : ''
        return (
          <section key={g} aria-label={`Giorno ${g}${data}`} className="mt-6 rounded-3xl bg-superficie p-5 ring-1 ring-white/10">
            <h2 className="flex items-center gap-2 font-titolo text-2xl uppercase"><Music size={20} className="text-fucsia" aria-hidden /> Giorno {g}<span className="text-base normal-case text-white/50">{data}</span></h2>
            {playlist && (
              <a href={playlist.link} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#1DB954] py-2.5 font-extrabold text-notte">
                Ascolta la playlist del giorno
              </a>
            )}
            <ul className="mt-3 space-y-2">
              {daLuoghi.map((b) => (
                <li key={`${b.titolo}-${b.luogo}`} className="flex items-start gap-3">
                  <span className="min-w-0 flex-1 text-sm"><b>{b.titolo}</b> · {b.artista}<span className="block text-xs text-white/55">{b.perche} ({b.luogo})</span></span>
                  <a href={linkSpotify(b)} target="_blank" rel="noreferrer" aria-label={`Apri su Spotify: ${b.titolo}`} className="p-1 text-[#1DB954]"><ExternalLink size={16} /></a>
                </li>
              ))}
              {proposte.map((b) => (
                <li key={b.id} className="flex items-start gap-3">
                  <span className="min-w-0 flex-1 text-sm"><b>{b.titolo}</b> · {b.artista}
                    <span className="block text-xs text-white/55">{b.perche ? `${b.perche} · ` : ''}proposta da {b.partecipante === io?.id ? 'te' : nome(b.partecipante)}</span></span>
                  <a href={linkSpotify(b)} target="_blank" rel="noreferrer" aria-label={`Apri su Spotify: ${b.titolo}`} className="p-1 text-[#1DB954]"><ExternalLink size={16} /></a>
                  {b.partecipante === io?.id && (
                    <button type="button" aria-label={`Togli ${b.titolo}`} onClick={() => void api.togliBrano(b.id).then(ricarica).catch(avvisaRete)} className="p-1 text-white/50"><X size={16} /></button>
                  )}
                </li>
              ))}
              {!daLuoghi.length && !proposte.length && <li className="text-sm text-white/45">Ancora nessun brano: proponine uno!</li>}
            </ul>
            <Proponi onAggiungi={(b) => api.proponiBrano({ ...b, paese, giorno: g }).then(ricarica)} />
            {io?.isAdmin && <LinkPlaylist paese={paese} giorno={g} attuale={playlist?.link} />}
          </section>
        )
      })}
    </Pagina>
  )
}
