import { useEffect, useState } from 'react'
import { EVENTO_RETE } from '../lib/avvisoRete'

/** Avviso breve in basso quando un'azione (cuore, quiz, parola, bingo…) non è stata salvata. */
export default function AvvisoRete({ durata = 3500 }: { durata?: number }) {
  const [visibile, setVisibile] = useState(false)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const mostra = () => { setVisibile(true); clearTimeout(timer); timer = setTimeout(() => setVisibile(false), durata) }
    window.addEventListener(EVENTO_RETE, mostra)
    return () => { window.removeEventListener(EVENTO_RETE, mostra); clearTimeout(timer) }
  }, [durata])
  if (!visibile) return null
  return (
    <p role="alert" className="fixed inset-x-4 bottom-6 z-50 mx-auto max-w-sm rounded-2xl bg-fucsia px-4 py-3 text-center text-sm font-bold text-white shadow-lg">
      Senza rete: non salvato, riprova
    </p>
  )
}
