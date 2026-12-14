import TitoloGradiente from '../componenti/TitoloGradiente'

/** Home provvisoria della Fase 1: titolo del viaggio e saluto personale. */
export default function Home({ nome }: { nome: string }) {
  return (
    <main className="min-h-dvh bg-notte px-6 pt-[max(3rem,env(safe-area-inset-top))]">
      <TitoloGradiente className="text-6xl">NYC × Mexico</TitoloGradiente>
      <p className="mt-6 text-2xl font-semibold">Ciao {nome}</p>
      <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/60">Estate 2027 · 5 viaggiatori</p>
    </main>
  )
}
