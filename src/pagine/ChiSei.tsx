import { useState } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowRight, Bell, BookOpen, Check, Clapperboard, Headphones, Languages, Luggage, MapPin } from 'lucide-react'
import { useSessione } from '../lib/SessioneContext'
import AttivaImpronta from '../componenti/AttivaImpronta'
import StatoNotifiche from '../push/StatoNotifiche'
import { useApiVoti } from '../lib/ApiVotiContext'
import { chiediPermesso, disiscrivi, iscrivi, pushSupportato } from '../push/push'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Avatar, { AVATAR, COLORI } from '../componenti/Avatar'

type Preferenze = { notifiche: boolean; parole: boolean; promemoria: boolean; consigli: boolean; partenza: boolean; posizione: boolean; audioguida: 'classica' | 'express' }
const PREDEFINITE: Preferenze = { notifiche: true, parole: true, promemoria: true, consigli: true, partenza: true, posizione: false, audioguida: 'classica' }

const INTERRUTTORI: { chiave: Exclude<keyof Preferenze, 'audioguida'>; titolo: string; sotto: string; icona: typeof Bell }[] = [
  { chiave: 'notifiche', titolo: 'Notifiche', sotto: 'Modifiche al viaggio e messaggi del gruppo', icona: Bell },
  { chiave: 'parole', titolo: 'Parole del giorno', sotto: 'Slang americano e spagnolo messicano, a sorpresa', icona: Languages },
  { chiave: 'promemoria', titolo: 'Promemoria', sotto: 'Prenotazioni e voti da finire', icona: BookOpen },
  { chiave: 'consigli', titolo: 'Consigli del venerdì', sotto: 'Un film, una canzone o un luogo per prepararsi al viaggio', icona: Clapperboard },
  { chiave: 'partenza', titolo: 'Promemoria per la partenza', sotto: 'Passaporto, ESTA, Messico e valigia, al momento giusto', icona: Luggage },
  { chiave: 'posizione', titolo: 'Posizione per i check-in', sotto: 'Solo quando l\'app è aperta', icona: MapPin },
]

/** "Chi sei": avatar, colore e preferenze. Si arriva qui dopo il trailer, si riapre dalla Home. */
export default function ChiSei() {
  const { partecipante, aggiorna } = useSessione()
  const api = useApiVoti()
  const naviga = useNavigate()
  const [avatar, setAvatar] = useState<string | null>(partecipante?.avatar ?? null)
  const [colore, setColore] = useState(partecipante?.colore ?? COLORI[0])
  const [pref, setPref] = useState<Preferenze>({ ...PREDEFINITE, ...(partecipante?.preferenze as Partial<Preferenze>) })
  const [salvo, setSalvo] = useState(false)
  const [errore, setErrore] = useState(false)
  if (!partecipante) return null

  async function avanti() {
    if (!avatar) return
    setSalvo(true); setErrore(false)
    // Il permesso per le notifiche va chiesto subito, dentro il tocco (iPhone lo richiede).
    const vuoleNotifiche = pref.notifiche || pref.parole || pref.promemoria || pref.consigli || pref.partenza
    const permesso = vuoleNotifiche && pushSupportato() ? chiediPermesso() : null
    try {
      await api.salvaProfilo({ avatar, colore, preferenze: pref, trailerVisto: true })
      if (permesso) void permesso.then((p) => (p === 'granted' ? iscrivi() : undefined)).catch(() => {})
      else if (!vuoleNotifiche) void disiscrivi().catch(() => {})
      aggiorna({ avatar, colore, preferenze: pref, trailerVisto: true })
      naviga('/vota/ny')
    } catch {
      setErrore(true); setSalvo(false)
    }
  }

  return (
    <Pagina>
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 14 }}>
        <Avatar avatar={avatar} colore={colore} nome={partecipante.nome} dimensione={96} className="shadow-[0_0_60px_rgba(255,79,160,0.35)]" />
      </motion.div>
      <TitoloGradiente className="mt-6 text-6xl">Ciao {partecipante.nome}</TitoloGradiente>
      <p className="mt-3 text-white/70">Scegli come ti vedranno gli altri quattro.</p>

      <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-arancio">Il tuo simbolo</h2>
      <div role="radiogroup" aria-label="Simbolo" className="mt-3 grid grid-cols-6 gap-2">
        {Object.entries(AVATAR).map(([chiave, { icona: Icona, nome }]) => (
          <button
            key={chiave}
            type="button"
            role="radio"
            aria-checked={avatar === chiave}
            aria-label={nome}
            onClick={() => setAvatar(chiave)}
            className={`grid aspect-square place-items-center rounded-2xl transition active:scale-90 ${avatar === chiave ? 'bg-white text-notte' : 'bg-superficie text-white/80 ring-1 ring-white/10'}`}
          >
            <Icona size={22} aria-hidden />
          </button>
        ))}
      </div>

      <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-arancio">Il tuo colore</h2>
      <div role="radiogroup" aria-label="Colore" className="mt-3 flex flex-wrap gap-3">
        {COLORI.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={colore === c}
            aria-label={`Colore ${c}`}
            onClick={() => setColore(c)}
            className={`grid size-10 place-items-center rounded-full transition active:scale-90 ${colore === c ? 'ring-2 ring-white ring-offset-2 ring-offset-notte' : ''}`}
            style={{ background: c }}
          >
            {colore === c && <Check size={18} className="text-notte" aria-hidden />}
          </button>
        ))}
      </div>

      <h2 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-arancio">Preferenze</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {INTERRUTTORI.map(({ chiave, titolo, sotto, icona: Icona }) => (
          <li key={chiave}>
            <button
              type="button"
              role="switch"
              aria-checked={pref[chiave]}
              aria-label={titolo}
              onClick={() => setPref((p) => ({ ...p, [chiave]: !p[chiave] }))}
              className="flex w-full items-center gap-3 rounded-2xl bg-superficie p-4 text-left ring-1 ring-white/10"
            >
              <Icona className="shrink-0 text-turchese" size={20} aria-hidden />
              <span className="flex-1">
                <span className="block font-semibold">{titolo}</span>
                <span className="block text-xs text-white/60">{sotto}</span>
              </span>
              <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${pref[chiave] ? 'bg-turchese' : 'bg-white/20'}`}>
                <span className={`absolute top-1 size-5 rounded-full bg-white transition-all ${pref[chiave] ? 'left-6' : 'left-1'}`} />
              </span>
            </button>
          </li>
        ))}
        <li className="flex items-center gap-3 rounded-2xl bg-superficie p-4 ring-1 ring-white/10">
          <Headphones className="shrink-0 text-turchese" size={20} aria-hidden />
          <span className="flex-1 font-semibold">Audioguida</span>
          <span role="radiogroup" aria-label="Audioguida" className="flex rounded-full bg-notte p-1">
            {(['classica', 'express'] as const).map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={pref.audioguida === a}
                onClick={() => setPref((p) => ({ ...p, audioguida: a }))}
                className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${pref.audioguida === a ? 'bg-white text-notte' : 'text-white/70'}`}
              >
                {a === 'classica' ? 'Classica' : 'Express'}
              </button>
            ))}
          </span>
        </li>
      </ul>

      <StatoNotifiche />
      <AttivaImpronta profilo />

      {errore && <p role="alert" className="mt-6 rounded-2xl bg-fucsia/15 p-4 text-sm text-fucsia">Non riesco a salvare: controlla la connessione e riprova.</p>}

      <button
        type="button"
        disabled={!avatar || salvo}
        onClick={avanti}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia via-arancio to-turchese py-4 font-extrabold text-notte transition active:scale-95 disabled:opacity-40"
      >
        {salvo ? 'Salvo…' : 'Avanti: si vota!'} <ArrowRight size={20} aria-hidden />
      </button>
      {!avatar && <p className="mt-2 text-center text-xs text-white/50">Scegli prima un simbolo</p>}
    </Pagina>
  )
}
