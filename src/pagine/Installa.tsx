import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Copy, Download, EllipsisVertical, PartyPopper, Share, Smartphone, SquarePlus } from 'lucide-react'
import { ambienteCorrente } from '../lib/ambiente'
import { useInstallazione, type EsitoInstallazione } from '../lib/installazione'
import { formattaCodice } from '../lib/codici'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Pulsante from '../componenti/Pulsante'

const PASSI_IPHONE = [
  { Icona: Share, testo: 'Tocca Condividi in basso in Safari' },
  { Icona: SquarePlus, testo: 'Scegli "Aggiungi alla schermata Home" e lascia attivo "Apri come app web"' },
  { Icona: Smartphone, testo: "Apri l'app dall'icona e inserisci il codice" },
]

const PASSI_ANDROID = [
  { Icona: EllipsisVertical, testo: 'Tocca il menu del browser (⋮ o ≡)' },
  { Icona: SquarePlus, testo: 'Scegli "Installa app" o "Aggiungi a schermata Home"' },
  { Icona: Smartphone, testo: "Apri l'app dall'icona sul telefono" },
]

function Passi({ passi }: { passi: typeof PASSI_IPHONE }) {
  return (
    <ol className="mt-8 flex flex-col gap-4">
      {passi.map(({ Icona, testo }, i) => (
        <li key={testo} className="flex items-center gap-4 rounded-2xl bg-superficie p-4">
          <span className="font-titolo text-3xl text-arancio">{i + 1}</span>
          <Icona className="shrink-0 text-turchese" aria-hidden />
          <span>{testo}</span>
        </li>
      ))}
    </ol>
  )
}

/** Dopo l'apertura del link: invita a salvare l'app sul telefono (pulsante su Android, istruzioni su iPhone). */
export default function Installa() {
  const codice = (useLocation().state as { codice?: string } | null)?.codice
  const { disponibile, installa } = useInstallazione()
  const [esito, setEsito] = useState<EsitoInstallazione | null>(null)
  const ambiente = ambienteCorrente()
  // iOS può avviare l'app installata sulla pagina aperta al momento dell'installazione (questa):
  // lì le istruzioni non servono più, si va all'avvio (che chiede il codice se serve).
  if (ambiente.installata || ambiente.os === 'altro') return <Navigate to="/" replace />

  return (
    <Pagina>
      <TitoloGradiente className="text-5xl">Salva l'app sul telefono</TitoloGradiente>

      {ambiente.os === 'android' && esito === 'accettata' && (
        <p className="mt-8 flex items-center gap-3 text-lg">
          <PartyPopper className="shrink-0 text-turchese" aria-hidden /> App installata! Aprila dall'icona sul telefono.
        </p>
      )}
      {ambiente.os === 'android' && esito !== 'accettata' && (disponibile ? (
        <Pulsante className="mt-10 w-full py-5 text-xl" onClick={async () => setEsito(await installa())}>
          <Download aria-hidden /> Installa l'app
        </Pulsante>
      ) : (
        <Passi passi={PASSI_ANDROID} />
      ))}

      {ambiente.os === 'ios' && ambiente.altroBrowserIos && (
        <>
          <p className="mt-8 text-lg">
            Su iPhone l'app si installa solo da Safari: da questo browser diventerebbe un semplice collegamento.
            Copia il link e aprilo in Safari.
          </p>
          <Pulsante
            className="mt-6"
            onClick={() => navigator.clipboard?.writeText(
              `${location.origin}${location.pathname}${codice ? `#/invito/${codice}` : ''}`,
            )}
          >
            <Copy size={18} aria-hidden /> Copia link
          </Pulsante>
        </>
      )}

      {ambiente.os === 'ios' && !ambiente.altroBrowserIos && (
        <>
          <Passi passi={PASSI_IPHONE} />
          {codice ? (
            <>
              <p className="mt-10 text-xs uppercase tracking-[0.2em] text-white/60">Il tuo codice</p>
              <p className="gradiente-tramonto font-titolo text-6xl tracking-wider">{formattaCodice(codice)}</p>
              <Pulsante className="mt-6" onClick={() => navigator.clipboard?.writeText(formattaCodice(codice))}>
                <Copy size={18} aria-hidden /> Copia codice
              </Pulsante>
            </>
          ) : (
            <p className="mt-10 text-white/70">Il codice è nel messaggio WhatsApp di Ciccio, oppure <Link className="underline" to="/accedi">inseriscilo qui</Link>.</p>
          )}
        </>
      )}

      <Link className="mt-10 block text-center text-white/60 underline" to="/" replace>
        {esito === 'accettata' ? 'Continua nel browser' : 'Più tardi'}
      </Link>
    </Pagina>
  )
}
