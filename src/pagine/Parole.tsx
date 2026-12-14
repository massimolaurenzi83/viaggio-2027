import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowLeft, CheckCircle2, Languages, MessageCircle } from 'lucide-react'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { useItinerario } from '../lib/useItinerario'
import { useSessione } from '../lib/SessioneContext'
import { NOME_LINGUA, oggi, PAROLE, parolaDelGiorno, VOCE_LINGUA } from '../giochi/parole'
import { PUNTI } from '../giochi/regole'
import { Ascolta } from '../componenti/Voce'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'
import { avvisaRete } from '../lib/avvisoRete'

const PREDEFINITE = { dataInizio: '2027-08-15', ordine: 'ny-mx' as const }

/** Parola del giorno: slang a New York, spagnolo o maya in Messico. Usarla davvero vale punti, se un altro conferma. */
export default function Parole() {
  const io = useSessione().partecipante
  const api = useApiGiochi()
  const { stato, ricarica } = useGiochi()
  const { impostazioni } = useItinerario()
  const [tutte, setTutte] = useState(false)
  const p = parolaDelGiorno(oggi(), impostazioni ?? PREDEFINITE)
  const mio = stato.parole.find((w) => w.partecipante === io?.id && w.parola === p.id)
  const nome = (id: string) => stato.punteggi.find((x) => x.id === id)?.nome ?? '?'
  const daConfermare = stato.parole.filter((w) => w.partecipante !== io?.id && !w.confermatoDa)
  const parola = (id: string) => PAROLE.find((x) => x.id === id)?.parola ?? id

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Parola del giorno</TitoloGradiente>

      <motion.section aria-label="Parola di oggi" initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="mt-6 rounded-3xl bg-gradient-to-br from-fucsia/25 via-superficie to-turchese/20 p-6 ring-1 ring-white/15">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-arancio"><Languages size={14} aria-hidden /> {NOME_LINGUA[p.lingua]}</p>
        <h2 className="mt-3 font-titolo text-5xl leading-none">{p.parola}</h2>
        <p className="mt-2 text-white/70">si dice <i>«{p.pronuncia}»</i></p>
        <div className="mt-3"><Ascolta testo={p.parola} lingua={VOCE_LINGUA[p.lingua]} mp3={`${import.meta.env.BASE_URL}audio/parole/${p.id}.mp3`} etichetta="Pronuncia" /></div>
        <p className="mt-4 text-lg">{p.significato}</p>
        <p className="mt-2 rounded-2xl bg-notte/50 p-3 text-white/85"><MessageCircle size={14} className="mr-1 inline text-turchese" aria-hidden />{p.esempio}</p>
        {mio ? (
          <p className="mt-4 flex items-center gap-2 font-bold text-turchese"><CheckCircle2 size={18} aria-hidden />
            {mio.confermatoDa ? `Confermata da ${nome(mio.confermatoDa)}: +${PUNTI.parola} punti` : 'Usata! Ora aspetta che un altro confermi.'}</p>
        ) : (
          <button type="button" onClick={() => void api.hoUsato(p.id).then(ricarica).catch(avvisaRete)}
            className="mt-4 w-full rounded-full bg-white py-3 font-extrabold text-notte">L'ho usata!</button>
        )}
        <p className="mt-2 text-center text-xs text-white/50">Usatela davvero con qualcuno del posto: se un altro di voi conferma, vale {PUNTI.parola} punti.</p>
      </motion.section>

      {daConfermare.length > 0 && (
        <section aria-label="Da confermare" className="mt-8">
          <h2 className="font-titolo text-2xl uppercase text-turchese">Da confermare</h2>
          <ul className="mt-3 space-y-2">
            {daConfermare.map((w) => (
              <li key={`${w.partecipante}-${w.parola}`} className="flex items-center gap-3 rounded-2xl bg-superficie p-3 ring-1 ring-white/10">
                <span className="flex-1 text-sm"><b>{nome(w.partecipante)}</b> dice di aver usato «{parola(w.parola)}»</span>
                <button type="button" onClick={() => void api.confermaParola(w.partecipante, w.parola).then(ricarica).catch(avvisaRete)}
                  aria-label={`Confermo: ${nome(w.partecipante)} ha usato «${parola(w.parola)}»`}
                  className="rounded-full bg-turchese px-3 py-1.5 text-sm font-bold text-notte">Confermo</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <button type="button" onClick={() => setTutte(!tutte)} aria-expanded={tutte} className="font-bold text-white/70 underline">
          {tutte ? 'Nascondi le altre parole' : `Tutte le parole (${PAROLE.length})`}
        </button>
        {tutte && (
          <ul className="mt-3 space-y-2">
            {PAROLE.map((x) => (
              <li key={x.id} className="rounded-2xl bg-superficie p-3 ring-1 ring-white/10">
                <span className="text-[10px] font-bold uppercase text-arancio">{NOME_LINGUA[x.lingua]}</span>
                <span className="block font-bold">{x.parola} <span className="font-normal text-white/55">«{x.pronuncia}»</span></span>
                <span className="text-sm text-white/70">{x.significato}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Pagina>
  )
}
