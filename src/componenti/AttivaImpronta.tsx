import { useEffect, useState } from 'react'
import { Copy, Fingerprint, ShieldCheck } from 'lucide-react'
import { useSessioneOpzionale } from '../lib/SessioneContext'
import { ErroreImprontaAnnullata, improntaDisponibile, improntaSegnata } from '../lib/impronta'
import { formattaCodice } from '../lib/codici'

const CHIAVE_CODICE = 'viaggio-2027:codice'

/**
 * Invito ad attivare l'accesso con impronta, così chi cancella i dati del browser rientra con un tocco.
 * Nella Home compare solo finché non è attiva; in "Chi sei" (profilo) mostra anche lo stato e il codice personale.
 */
export default function AttivaImpronta({ profilo = false }: { profilo?: boolean }) {
  const sessione = useSessioneOpzionale()
  const [disponibile, setDisponibile] = useState(false)
  const [attiva, setAttiva] = useState(improntaSegnata())
  const [lavoro, setLavoro] = useState(false)
  const [errore, setErrore] = useState(false)
  const [copiato, setCopiato] = useState(false)
  const codice = profilo ? localStorage.getItem(CHIAVE_CODICE) : null

  useEffect(() => {
    let vivo = true
    improntaDisponibile().then((si) => { if (vivo) setDisponibile(si) })
    return () => { vivo = false }
  }, [])

  async function attivala() {
    setLavoro(true); setErrore(false)
    try {
      await sessione?.attivaImpronta()
      setAttiva(improntaSegnata())
    } catch (e) {
      if (!(e instanceof ErroreImprontaAnnullata)) setErrore(true)
    } finally { setLavoro(false) }
  }

  const blocco = !!sessione && disponibile && (profilo || !attiva) && (
    <div className="mt-4 rounded-3xl bg-gradient-to-r from-turchese/20 to-fucsia/15 p-5 ring-1 ring-turchese/40">
      {attiva ? (
        <p className="flex items-center gap-2 font-semibold"><ShieldCheck size={20} className="text-turchese" aria-hidden /> Accesso con impronta attivo su questo telefono</p>
      ) : (
        <>
          <p className="flex items-center gap-2 font-titolo text-xl uppercase"><Fingerprint size={22} className="text-turchese" aria-hidden /> Proteggi il tuo accesso</p>
          <p className="mt-1 text-sm text-white/70">Se un giorno cancelli i dati del browser, rientri con l'impronta o il Face ID invece del codice.</p>
          <button type="button" onClick={() => void attivala()} disabled={lavoro}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-bold text-notte disabled:opacity-50">
            <Fingerprint size={18} aria-hidden /> Attiva l'impronta
          </button>
          {errore && <p role="alert" className="mt-2 text-sm text-fucsia">Non sono riuscito ad attivarla: controlla la connessione e riprova.</p>}
        </>
      )}
    </div>
  )

  return (
    <>
      {blocco}
      {codice && (
        <div className="mt-4 rounded-2xl bg-superficie p-4 ring-1 ring-white/10">
          <p className="text-sm text-white/70">Il tuo codice personale: salvalo nelle note o fai uno screenshot.</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="font-titolo text-3xl tracking-widest">{formattaCodice(codice)}</span>
            <button type="button" onClick={() => { void navigator.clipboard?.writeText(formattaCodice(codice)).then(() => setCopiato(true)) }}
              className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-white/20">
              <Copy size={14} aria-hidden /> {copiato ? 'Copiato' : 'Copia'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
