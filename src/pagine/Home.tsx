import { Link } from 'react-router'
import { Download } from 'lucide-react'
import { ambienteCorrente } from '../lib/ambiente'
import TitoloGradiente from '../componenti/TitoloGradiente'

/** Home provvisoria della Fase 1: titolo del viaggio, saluto personale e promemoria di installazione. */
export default function Home({ nome }: { nome: string }) {
  const ambiente = ambienteCorrente()
  const daInstallare = !ambiente.installata && ambiente.os !== 'altro'
  return (
    <main className="min-h-dvh bg-notte px-6 pt-[max(3rem,env(safe-area-inset-top))]">
      <TitoloGradiente className="text-6xl">NYC × Mexico</TitoloGradiente>
      <p className="mt-6 text-2xl font-semibold">Ciao {nome}</p>
      <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/60">Estate 2027 · 5 viaggiatori</p>
      {daInstallare && (
        <Link
          to="/installa"
          className="mt-8 flex items-center gap-3 rounded-2xl bg-superficie p-4 font-semibold ring-1 ring-fucsia/60"
        >
          <Download className="shrink-0 text-fucsia" aria-hidden /> Salva l'app sul telefono
        </Link>
      )}
    </main>
  )
}
