import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Copy, ExternalLink } from 'lucide-react'
import { useSessione } from '../lib/SessioneContext'
import { ambienteCorrente } from '../lib/ambiente'
import { estraiCodice, formattaCodice } from '../lib/codici'
import { MESSAGGI, tipoProblema, type Problema } from '../lib/messaggi'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Pulsante from '../componenti/Pulsante'
import AvvisoServer from '../componenti/AvvisoServer'
import Messaggio from '../componenti/Messaggio'

/** Apertura del link personale ricevuto su WhatsApp. */
export default function Invito() {
  const { codice: grezzo = '' } = useParams()
  const codice = estraiCodice(grezzo) ?? grezzo.toUpperCase()
  const { accedi } = useSessione()
  const navigate = useNavigate()
  const [ambiente] = useState(ambienteCorrente)
  const [problema, setProblema] = useState<Problema | null>(null)
  const [tentativo, setTentativo] = useState(0)
  const avviato = useRef(-1)

  useEffect(() => {
    if (ambiente.browserInterno || avviato.current === tentativo) return
    avviato.current = tentativo
    accedi(codice).then(
      () => {
        if (ambiente.os !== 'altro' && !ambiente.installata) navigate('/installa', { replace: true, state: { codice } })
        else navigate('/', { replace: true })
      },
      (e) => setProblema(tipoProblema(e)),
    )
  }, [accedi, ambiente, codice, navigate, tentativo])

  if (ambiente.browserInterno) {
    return (
      <Pagina>
        <TitoloGradiente className="text-5xl">Quasi pronti</TitoloGradiente>
        <p className="mt-6 text-lg">
          Apri questo link in {ambiente.os === 'ios' ? 'Safari' : 'Chrome'}: dal menu in alto scegli "Apri nel browser".
        </p>
        <p className="mt-8 text-xs uppercase tracking-[0.2em] text-white/60">Il tuo codice</p>
        <p className="font-titolo text-5xl tracking-wider">{formattaCodice(codice)}</p>
        <Pulsante className="mt-8" onClick={() => navigator.clipboard?.writeText(window.location.href)}>
          <Copy size={18} aria-hidden /> Copia link
        </Pulsante>
        <ExternalLink className="mt-6 text-white/40" aria-hidden />
      </Pagina>
    )
  }

  return (
    <Pagina>
      <TitoloGradiente className="text-5xl">Benvenuto a bordo</TitoloGradiente>
      {problema === null && <p className="mt-6 text-white/70">Ti sto riconoscendo…</p>}
      {problema === 'server' && (
        <AvvisoServer onRiprova={() => { setProblema(null); setTentativo((t) => t + 1) }} />
      )}
      {(problema === 'codice' || problema === 'tentativi') && <Messaggio testo={MESSAGGI[problema]} />}
    </Pagina>
  )
}
