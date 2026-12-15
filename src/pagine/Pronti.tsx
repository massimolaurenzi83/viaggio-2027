import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Check, ExternalLink, Plus, X } from 'lucide-react'
import { useApiVoti } from '../lib/ApiVotiContext'
import type { Partecipante } from '../lib/sessione'
import type { StatoPronti } from '../lib/voti'
import { documentiPer, GRUPPO, VALIGIA, vociPer, type VocePronti } from '../contenuti/partenza'
import Pagina from '../componenti/Pagina'
import TastoIndietro from '../componenti/TastoIndietro'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Avatar from '../componenti/Avatar'
import Messaggio from '../componenti/Messaggio'

const NON_SALVA = 'Non riesco a salvare: controlla la connessione e riprova.'

/** Anello di avanzamento di una persona. */
function Anello({ nome, avatar, colore, percento }: { nome: string; avatar: string | null; colore: string; percento: number }) {
  const r = 26, giro = 2 * Math.PI * r
  return (
    <figure className="flex flex-col items-center gap-1">
      <div role="img" aria-label={`${nome}: ${percento}%`} className="relative size-16">
        <svg viewBox="0 0 64 64" className="size-16 -rotate-90" aria-hidden>
          <circle cx="32" cy="32" r={r} fill="none" stroke="currentColor" strokeWidth="6" className="text-white/10" />
          <motion.circle cx="32" cy="32" r={r} fill="none" stroke={colore} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={giro} initial={{ strokeDashoffset: giro }} animate={{ strokeDashoffset: giro * (1 - percento / 100) }}
            transition={{ duration: 1, ease: 'easeOut' }} />
        </svg>
        <Avatar avatar={avatar} colore={colore} nome={nome} dimensione={36} className="absolute inset-0 m-auto" />
      </div>
      <figcaption className="text-xs font-semibold">{nome}</figcaption>
      <span className="text-xs text-white/60">{percento}%</span>
    </figure>
  )
}

/** Una voce con la sua casella. */
function Riga({ voce, fatta, nota, azione, onCambia }: { voce: VocePronti; fatta: boolean; nota?: string; azione?: ReactNode; onCambia: (fatta: boolean) => void }) {
  return (
    <li className="rounded-2xl bg-superficie p-4 ring-1 ring-white/10">
      <div className="flex items-start gap-2">
      <label className="flex flex-1 cursor-pointer items-start gap-3">
        <input type="checkbox" checked={fatta} onChange={(e) => onCambia(e.target.checked)} className="peer sr-only" />
        <span aria-hidden className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg ring-2 peer-focus-visible:ring-turchese ${fatta ? 'bg-turchese text-notte ring-turchese' : 'ring-white/30'}`}>
          {fatta && <Check size={16} strokeWidth={3} />}
        </span>
        <span className={`font-semibold ${fatta ? 'text-white/60 line-through' : ''}`}>{voce.titolo}</span>
      </label>
      {azione}
      </div>
      {nota && <p className="ml-9 mt-1 text-xs text-turchese">{nota}</p>}
      {voce.spiega && <p className="ml-9 mt-2 text-sm text-white/70">{voce.spiega}</p>}
      {voce.link && (
        <a href={voce.link.url} target="_blank" rel="noreferrer" className="ml-9 mt-2 inline-flex items-center gap-1 text-sm font-semibold text-arancio">
          {voce.link.etichetta} <ExternalLink size={14} aria-hidden />
        </a>
      )}
    </li>
  )
}

/** "Pronti a partire": documenti, cose di gruppo e valigia, con gli anelli di tutti. */
export default function Pronti({ partecipante }: { partecipante: Partecipante }) {
  const api = useApiVoti()
  const [stato, setStato] = useState<StatoPronti | null>(null)
  const [errore, setErrore] = useState<string | null>(null)
  const [nuova, setNuova] = useState('')

  useEffect(() => {
    let vivo = true
    api.pronti().then((s) => { if (vivo) setStato(s) }).catch(() => { if (vivo) setErrore('Non riesco a caricare la lista: controlla la connessione.') })
    return () => { vivo = false }
  }, [api])

  if (!stato) {
    return (
      <Pagina>
        <TastoIndietro to="/">Home</TastoIndietro>
        <TitoloGradiente className="mt-4 text-5xl">Pronti a partire</TitoloGradiente>
        {errore ? <Messaggio testo={errore} /> : <p className="mt-6 text-white/60">Un attimo…</p>}
      </Pagina>
    )
  }

  /** Cambia subito sullo schermo; se il salvataggio fallisce torna com'era. */
  async function prova(cambia: (s: StatoPronti) => StatoPronti, salva: () => Promise<unknown>) {
    const prima = stato!
    setErrore(null)
    setStato(cambia(prima))
    try { await salva() } catch { setStato(prima); setErrore(NON_SALVA) }
  }

  const fatta = (id: string) => stato.mie_voci.includes(id)
  const segna = (id: string, si: boolean) => prova(
    (s) => ({ ...s, mie_voci: si ? [...s.mie_voci, id] : s.mie_voci.filter((v) => v !== id) }),
    () => api.segnaPronto(id, si),
  )
  const chiGruppo = (id: string) => stato.gruppo.find((g) => g.voce === id)?.chi
  const segnaGruppo = (id: string, si: boolean) => prova(
    (s) => ({ ...s, gruppo: si ? [...s.gruppo, { voce: id, chi: partecipante.nome }] : s.gruppo.filter((g) => g.voce !== id) }),
    () => api.segnaPronto(id, si),
  )

  async function aggiungi(e: FormEvent) {
    e.preventDefault()
    const testo = nuova.trim()
    if (!testo) return
    setErrore(null)
    try {
      const id = await api.aggiungiMia(testo)
      setStato((s) => s && { ...s, mie: [...s.mie, { id, testo, fatta: false }] })
      setNuova('')
    } catch { setErrore(NON_SALVA) }
  }

  // Anelli: per me contano le spunte sullo schermo, per gli altri i conteggi del server.
  const gruppoFatte = stato.gruppo.length
  const anelli = stato.persone.map((p) => {
    const mia = p.id === partecipante.id
    const voci = mia ? stato.mie_voci.length : p.voci
    const mie = mia ? stato.mie.length : p.mie
    const mieFatte = mia ? stato.mie.filter((m) => m.fatta).length : p.mie_fatte
    const totale = vociPer(p.nome) + mie
    return { ...p, percento: Math.min(100, Math.round(((voci + gruppoFatte + mieFatte) / totale) * 100)) }
  })

  return (
    <Pagina>
      <TastoIndietro to="/">Home</TastoIndietro>
      <TitoloGradiente className="mt-4 text-5xl">Pronti a partire</TitoloGradiente>
      <p className="mt-2 text-white/70">Documenti, cose di gruppo e valigia: spunta quando hai fatto.</p>

      <section aria-label="A che punto siamo" className="mt-6 flex flex-wrap justify-between gap-3 rounded-3xl bg-gradient-to-r from-turchese/15 to-fucsia/15 p-4 ring-1 ring-white/10">
        {anelli.map((a) => <Anello key={a.id} nome={a.nome} avatar={a.avatar} colore={a.colore} percento={a.percento} />)}
      </section>

      {errore && <Messaggio testo={errore} />}

      <section aria-label="I miei documenti" className="mt-8">
        <h2 className="font-titolo text-2xl uppercase text-turchese">I miei documenti</h2>
        <ul className="mt-3 flex flex-col gap-3">
          {documentiPer(partecipante.nome).map((v) => <Riga key={v.id} voce={v} fatta={fatta(v.id)} onCambia={(si) => void segna(v.id, si)} />)}
        </ul>
      </section>

      <section aria-label="Cose di gruppo" className="mt-8">
        <h2 className="font-titolo text-2xl uppercase text-arancio">Cose di gruppo</h2>
        <p className="text-sm text-white/60">Basta che uno le spunti e valgono per tutti.</p>
        <ul className="mt-3 flex flex-col gap-3">
          {GRUPPO.map((v) => {
            const chi = chiGruppo(v.id)
            return <Riga key={v.id} voce={v} fatta={!!chi} nota={chi ? `Fatto da ${chi}` : undefined} onCambia={(si) => void segnaGruppo(v.id, si)} />
          })}
        </ul>
      </section>

      <section aria-label="La mia valigia" className="mt-8">
        <h2 className="font-titolo text-2xl uppercase text-fucsia">La mia valigia</h2>
        <p className="text-sm text-white/60">Le tue voci le vedi solo tu.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {VALIGIA.map((v) => <Riga key={v.id} voce={v} fatta={fatta(v.id)} onCambia={(si) => void segna(v.id, si)} />)}
          {stato.mie.map((m) => (
            <Riga key={m.id} voce={{ id: String(m.id), titolo: m.testo }} fatta={m.fatta}
              onCambia={(si) => void prova((s) => ({ ...s, mie: s.mie.map((x) => x.id === m.id ? { ...x, fatta: si } : x) }), () => api.segnaMia(m.id, si))}
              azione={
                <button type="button" aria-label={`Togli ${m.testo}`} className="rounded-full p-1 text-white/60 ring-1 ring-white/10"
                  onClick={() => void prova((s) => ({ ...s, mie: s.mie.filter((x) => x.id !== m.id) }), () => api.togliMia(m.id))}>
                  <X size={16} aria-hidden />
                </button>
              } />
          ))}
        </ul>
        <form onSubmit={(e) => void aggiungi(e)} className="mt-3 flex gap-2">
          <input aria-label="Aggiungi una voce alla valigia" value={nuova} onChange={(e) => setNuova(e.target.value)} maxLength={80}
            placeholder="Aggiungi una cosa da mettere in valigia"
            className="min-w-0 flex-1 rounded-2xl border border-white/15 bg-superficie px-4 py-3 text-white placeholder:text-white/40 focus:border-turchese focus:outline-none" />
          <button type="submit" disabled={!nuova.trim()} className="inline-flex items-center gap-1 rounded-2xl bg-white px-4 font-bold text-notte disabled:opacity-40">
            <Plus size={16} aria-hidden /> Aggiungi
          </button>
        </form>
      </section>

      <p className="mt-8 text-sm text-white/60">Ti avviso io con una notifica quando è il momento: passaporto a fine gennaio, ESTA a marzo, Messico a giugno, valigia una settimana prima.</p>
    </Pagina>
  )
}
