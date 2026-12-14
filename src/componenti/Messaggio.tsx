import { TriangleAlert } from 'lucide-react'

export default function Messaggio({ testo }: { testo: string }) {
  return (
    <p role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-fucsia/60 bg-fucsia/10 p-4 text-sm">
      <TriangleAlert className="mt-0.5 shrink-0 text-fucsia" size={18} aria-hidden /> {testo}
    </p>
  )
}
