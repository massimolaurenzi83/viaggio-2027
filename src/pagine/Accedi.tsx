import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Fingerprint, LogIn } from 'lucide-react'
import { ErroreImprontaAnnullata, ErroreImprontaSconosciuta, improntaDisponibile } from '../lib/impronta'
import { useSessione } from '../lib/SessioneContext'
import { CODICE_DIGITATO, MESSAGGI, tipoProblema, type Problema } from '../lib/messaggi'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Pulsante from '../componenti/Pulsante'
import AvvisoServer from '../componenti/AvvisoServer'
import Messaggio from '../componenti/Messaggio'

/** Inserimento del codice personale (o del link) quando il dispositivo non è ancora collegato. */
export default function Accedi() {
  const { accedi, accediImpronta } = useSessione()
  const navigate = useNavigate()
  const [testo, setTesto] = useState('')
  const [problema, setProblema] = useState<Problema | null>(null)
  const [invio, setInvio] = useState(false)
  const [conImpronta, setConImpronta] = useState(false)
  const [sconosciuta, setSconosciuta] = useState(false)

  useEffect(() => {
    let vivo = true
    improntaDisponibile().then((si) => { if (vivo) setConImpronta(si) })
    return () => { vivo = false }
  }, [])

  async function entraConImpronta() {
    setInvio(true); setProblema(null); setSconosciuta(false)
    try {
      await accediImpronta()
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof ErroreImprontaSconosciuta) setSconosciuta(true)
      else if (!(err instanceof ErroreImprontaAnnullata)) setProblema(tipoProblema(err))
    } finally {
      setInvio(false)
    }
  }

  async function entra(e?: FormEvent) {
    e?.preventDefault()
    setInvio(true)
    setProblema(null)
    try {
      await accedi(testo)
      navigate('/', { replace: true })
    } catch (err) {
      setProblema(tipoProblema(err))
    } finally {
      setInvio(false)
    }
  }

  return (
    <Pagina>
      <TitoloGradiente className="text-6xl">NYC × Mexico</TitoloGradiente>
      {conImpronta && (
        <Pulsante type="button" onClick={() => void entraConImpronta()} disabled={invio} className="mt-10 w-full">
          <Fingerprint size={20} aria-hidden /> Entra con l'impronta
        </Pulsante>
      )}
      <form onSubmit={entra} className={`${conImpronta ? 'mt-8' : 'mt-10'} flex flex-col gap-4`}>
        <label htmlFor="codice" className="text-sm text-white/70">Inserisci il tuo codice o incolla il link</label>
        <input
          id="codice"
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="XXXX-XXXX"
          className="rounded-2xl border border-white/15 bg-superficie px-5 py-4 font-titolo text-3xl tracking-widest text-white placeholder:text-white/25 focus:border-turchese focus:outline-none"
        />
        <Pulsante type="submit" disabled={invio || !testo.trim()}><LogIn size={18} aria-hidden /> Entra</Pulsante>
      </form>
      <p className="mt-6 text-sm text-white/60">Hai cancellato i dati del browser? Niente paura, i tuoi voti sono salvi: entra con l'impronta o incolla il link che hai ricevuto su WhatsApp.</p>
      {sconosciuta && <Messaggio testo="Questa impronta non è attiva per questo viaggio: entra con il tuo link, poi riattivala dalla Home." />}
      {problema === 'server' && <AvvisoServer onRiprova={() => entra()} />}
      {(problema === 'codice' || problema === 'tentativi') && <Messaggio testo={problema === 'codice' ? CODICE_DIGITATO : MESSAGGI[problema]} />}
    </Pagina>
  )
}
