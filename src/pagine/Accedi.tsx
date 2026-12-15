import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { LogIn } from 'lucide-react'
import { useSessione } from '../lib/SessioneContext'
import { CODICE_DIGITATO, MESSAGGI, tipoProblema, type Problema } from '../lib/messaggi'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Pulsante from '../componenti/Pulsante'
import AvvisoServer from '../componenti/AvvisoServer'
import Messaggio from '../componenti/Messaggio'

/** Inserimento del codice personale (o del link) quando il dispositivo non è ancora collegato. */
export default function Accedi() {
  const { accedi } = useSessione()
  const navigate = useNavigate()
  const [testo, setTesto] = useState('')
  const [problema, setProblema] = useState<Problema | null>(null)
  const [invio, setInvio] = useState(false)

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
      <form onSubmit={entra} className="mt-10 flex flex-col gap-4">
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
      {problema === 'server' && <AvvisoServer onRiprova={() => entra()} />}
      {(problema === 'codice' || problema === 'tentativi') && <Messaggio testo={problema === 'codice' ? CODICE_DIGITATO : MESSAGGI[problema]} />}
    </Pagina>
  )
}
