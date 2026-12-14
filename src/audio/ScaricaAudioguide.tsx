import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Download } from 'lucide-react'
import { audioguidaPer, urlAudio } from './audioguide'
import { contaPronti, scaricaAudio } from './offline'

/** "Scarica le audioguide per l'offline": tutte quelle dei luoghi dell'itinerario, in un tocco, prima di partire. */
export default function ScaricaAudioguide({ slugs }: { slugs: string[] }) {
  const urls = useMemo(
    () => [...new Set(slugs)].filter((s) => audioguidaPer(s)).flatMap((s) => [urlAudio(s, 'classica'), urlAudio(s, 'express')]),
    [slugs],
  )
  const [pronti, setPronti] = useState(0)
  const [stato, setStato] = useState<'fermo' | 'scarica' | 'errore'>('fermo')
  useEffect(() => { void contaPronti(urls).then(setPronti) }, [urls])
  if (!urls.length) return null
  const tutti = pronti === urls.length

  async function scarica() {
    setStato('scarica')
    const esito = await scaricaAudio(urls, setPronti)
    setStato(esito.falliti ? 'errore' : 'fermo')
  }

  return (
    <section aria-label="Audioguide offline" className="mt-6 rounded-2xl bg-superficie p-4 ring-1 ring-white/10">
      {tutti ? (
        <p className="flex items-center gap-2 text-sm font-bold text-turchese"><CheckCircle2 size={18} aria-hidden /> Audioguide pronte anche senza rete ({urls.length / 2})</p>
      ) : (
        <>
          <button type="button" onClick={scarica} disabled={stato === 'scarica'}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 font-bold text-notte disabled:opacity-60">
            <Download size={18} aria-hidden /> {stato === 'scarica' ? 'Scarico le audioguide…' : "Scarica le audioguide per l'offline"}
          </button>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Audioguide scaricate"
            aria-valuemin={0} aria-valuemax={urls.length} aria-valuenow={pronti}>
            <div className="h-full bg-gradient-to-r from-fucsia to-arancio transition-all" style={{ width: `${(pronti / urls.length) * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-white/55">{pronti} di {urls.length} file · fatelo col Wi-Fi prima di partire</p>
          {stato === 'errore' && <p role="alert" className="mt-1 text-xs text-fucsia">Alcune audioguide non sono arrivate: riprova con una rete migliore.</p>}
        </>
      )}
    </section>
  )
}
