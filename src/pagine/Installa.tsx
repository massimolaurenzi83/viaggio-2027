import { Link, Navigate, useLocation } from 'react-router'
import { ambienteCorrente } from '../lib/ambiente'
import { Copy, Share, Smartphone, SquarePlus } from 'lucide-react'
import { formattaCodice } from '../lib/codici'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Pagina from '../componenti/Pagina'
import Pulsante from '../componenti/Pulsante'

const PASSI = [
  { Icona: Share, testo: 'Tocca Condividi in basso in Safari' },
  { Icona: SquarePlus, testo: 'Scegli "Aggiungi alla schermata Home"' },
  { Icona: Smartphone, testo: "Apri l'app dall'icona e inserisci il codice" },
]

/** Istruzioni per iPhone: l'app installata non vede la sessione di Safari, quindi serve il codice. */
export default function Installa() {
  const codice = (useLocation().state as { codice?: string } | null)?.codice
  // iOS può avviare l'app installata sulla pagina aperta al momento dell'installazione (questa):
  // lì le istruzioni non servono più, si va all'avvio (che chiede il codice se serve).
  if (ambienteCorrente().installata) return <Navigate to="/" replace />
  return (
    <Pagina>
      <TitoloGradiente className="text-5xl">Installa l'app</TitoloGradiente>
      <ol className="mt-8 flex flex-col gap-4">
        {PASSI.map(({ Icona, testo }, i) => (
          <li key={testo} className="flex items-center gap-4 rounded-2xl bg-superficie p-4">
            <span className="font-titolo text-3xl text-arancio">{i + 1}</span>
            <Icona className="shrink-0 text-turchese" aria-hidden />
            <span>{testo}</span>
          </li>
        ))}
      </ol>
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
    </Pagina>
  )
}
