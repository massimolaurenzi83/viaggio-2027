import { CloudOff, RotateCw } from 'lucide-react'
import Pulsante from './Pulsante'

export default function AvvisoServer({ onRiprova }: { onRiprova: () => void }) {
  return (
    <div role="alert" className="mt-10 flex flex-col items-start gap-4 rounded-2xl bg-superficie p-6">
      <CloudOff className="text-arancio" size={32} aria-hidden />
      <p className="text-lg font-semibold">Il server non risponde, riprova tra poco.</p>
      <Pulsante onClick={onRiprova}><RotateCw size={18} aria-hidden /> Riprova</Pulsante>
    </div>
  )
}
