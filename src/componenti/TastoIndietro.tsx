import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'

/** Tasto "indietro" fisso in alto: sotto l'orologio dell'iPhone, ben leggibile, sempre visibile anche scorrendo. */
export default function TastoIndietro({ to, children }: { to: string; children: ReactNode }) {
  return (
    <>
      <div
        data-barra-indietro
        className="pointer-events-none fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-notte via-notte/85 to-transparent px-4 pb-4 pt-[calc(env(safe-area-inset-top)+0.5rem)]"
      >
        <Link
          to={to}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white shadow-lg ring-1 ring-white/20 backdrop-blur-md active:scale-95"
        >
          <ArrowLeft size={18} aria-hidden /> {children}
        </Link>
      </div>
      {/* Occupa il posto del tasto, così il titolo non ci finisce sotto. */}
      <div className="h-8" aria-hidden />
    </>
  )
}
