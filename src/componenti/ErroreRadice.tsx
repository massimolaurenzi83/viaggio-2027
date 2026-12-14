import { Component, type ReactNode } from 'react'
import { RotateCw, TriangleAlert } from 'lucide-react'
import Pulsante from './Pulsante'

/** Ultima rete di sicurezza: un errore imprevisto mostra un messaggio con Ricarica invece di una pagina bianca. */
export default class ErroreRadice extends Component<{ children: ReactNode }, { errore: boolean }> {
  state = { errore: false }

  static getDerivedStateFromError() {
    return { errore: true }
  }

  render() {
    if (!this.state.errore) return this.props.children
    return (
      <main className="grid min-h-dvh place-items-center bg-notte px-6">
        <div role="alert" className="flex flex-col items-start gap-4 rounded-2xl bg-superficie p-6">
          <TriangleAlert className="text-arancio" size={32} aria-hidden />
          <p className="text-lg font-semibold">Qualcosa non va. Riprova tra poco.</p>
          <Pulsante onClick={() => window.location.reload()}><RotateCw size={18} aria-hidden /> Ricarica</Pulsante>
        </div>
      </main>
    )
  }
}
