import { Sparkles } from 'lucide-react'

/** Riquadro fisso "Il lato di Aurora": la nota leggera e pop di ogni luogo. */
export default function LatoAurora({ testo }: { testo: string }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-fucsia/25 via-superficie to-turchese/20 p-5 ring-1 ring-fucsia/40">
      <Sparkles className="absolute -right-2 -top-2 size-20 text-fucsia/20" aria-hidden />
      <h2 className="font-titolo text-2xl uppercase tracking-wide text-fucsia">Il lato di Aurora</h2>
      <p className="mt-2 text-[15px] leading-relaxed">{testo}</p>
    </section>
  )
}
