import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, RotateCcw, X } from 'lucide-react'
import { luogoPerSlug } from '../contenuti/catalogo'
import { useItinerario } from '../lib/useItinerario'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { useAlbum, useApiAlbum } from '../lib/ApiAlbumContext'
import { statistiche } from '../riepilogo/statistiche'
import { diapositive } from '../riepilogo/diapositive'
import { formatoVideo, registraVideo } from '../riepilogo/video'

/** "Il nostro viaggio": il filmato finale stile Wrapped, rivedibile ed esportabile come video. */
export default function IlNostroViaggio({ automatico = true }: { automatico?: boolean }) {
  const { voci, impostazioni } = useItinerario()
  const { stato } = useGiochi()
  const { foto } = useAlbum()
  const apiAlbum = useApiAlbum()
  const apiGiochi = useApiGiochi()
  const nome = (id: string) => stato.punteggi.find((p) => p.id === id)?.nome ?? '?'

  const lista = useMemo(() => diapositive(statistiche({
    voci, giochi: stato, album: foto, impostazioni,
    luogo: (s) => { const l = luogoPerSlug(s); return l && { posizione: l.posizione, nome: l.nome } },
  }), nome), [voci, stato, foto, impostazioni]) // eslint-disable-line react-hooks/exhaustive-deps

  const [i, setI] = useState(0)
  const [link, setLink] = useState<Record<string, string>>({})
  const [video, setVideo] = useState<{ stato: 'pronto' | 'registra' | 'errore'; p: number; testo?: string }>({ stato: 'pronto', p: 0 })
  const d = lista[Math.min(i, lista.length - 1)]

  // Link alle foto più votate (bucket privati).
  useEffect(() => {
    const foto = lista.flatMap((x) => (x.foto ? [x.foto] : [])).filter((f) => !link[f.percorso])
    if (!foto.length) return
    void apiAlbum.links(foto.filter((f) => !f.sfida).map((f) => f.percorso)).then((m) => setLink((l) => ({ ...l, ...m }))).catch(() => {})
    for (const f of foto.filter((x) => x.sfida)) void apiGiochi.linkFoto(f.percorso).then((u) => setLink((l) => ({ ...l, [f.percorso]: u }))).catch(() => {})
  }, [lista]) // eslint-disable-line react-hooks/exhaustive-deps

  // Avanzamento automatico, come un filmato.
  useEffect(() => {
    if (!automatico || video.stato === 'registra' || i >= lista.length - 1) return
    const t = setTimeout(() => setI((x) => x + 1), d.durata)
    return () => clearTimeout(t)
  }, [i, automatico, d, lista.length, video.stato])

  async function salva() {
    if (!formatoVideo()) { setVideo({ stato: 'errore', p: 0, testo: 'Salvataggio come video non disponibile su questo telefono: guardatelo qui o fate una registrazione dello schermo.' }); return }
    setVideo({ stato: 'registra', p: 0 })
    try {
      const immagini: Record<string, HTMLImageElement> = {}
      await Promise.all(lista.flatMap((x) => (x.foto && link[x.foto.percorso] ? [x.foto.percorso] : [])).map(async (p) => {
        const img = new Image(); img.crossOrigin = 'anonymous'; img.src = link[p]
        await img.decode().then(() => { immagini[p] = img }).catch(() => {})
      }))
      const blob = await registraVideo(lista, immagini, (p) => setVideo({ stato: 'registra', p }))
      const file = new File([blob], `il-nostro-viaggio-2027.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: blob.type })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {})
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click() }
      setVideo({ stato: 'pronto', p: 0 })
    } catch {
      setVideo({ stato: 'errore', p: 0, testo: 'Video non riuscito: riprova con lo schermo acceso e la pagina aperta.' })
    }
  }

  if (!d) return null
  const img = d.foto ? link[d.foto.percorso] : undefined
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-notte pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex gap-1 px-3" aria-hidden>
        {lista.map((x, n) => (
          <span key={n} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
            <motion.span className="block h-full bg-white" initial={false}
              animate={{ width: n < i ? '100%' : n === i && automatico ? '100%' : '0%' }}
              transition={{ duration: n === i && automatico ? x.durata / 1000 : 0, ease: 'linear' }} />
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-end px-3"><Link to="/" aria-label="Chiudi" className="p-2"><X /></Link></div>

      <div className="relative flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}
            className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            {img && <img src={img} alt="" className="absolute inset-0 size-full object-cover opacity-80" />}
            {img && <span className="absolute inset-0 bg-gradient-to-b from-transparent via-notte/30 to-notte" />}
            <div className={`relative ${img ? 'mt-auto pb-10' : ''}`}>
              {d.tipo === 'apertura' || d.tipo === 'chiusura'
                ? <h1 className="bg-gradient-to-r from-fucsia via-arancio to-turchese bg-clip-text font-titolo text-7xl uppercase leading-none text-transparent">{d.titolo}</h1>
                : <p className="text-lg font-bold uppercase tracking-widest text-arancio">{d.titolo}</p>}
              {d.grande && (
                <motion.p initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, type: 'spring' }}
                  className="mt-3 bg-gradient-to-r from-fucsia via-arancio to-turchese bg-clip-text font-titolo text-6xl uppercase leading-none text-transparent">{d.grande}</motion.p>
              )}
              {d.righe && <ul className="mt-6 space-y-3 text-2xl font-semibold">{d.righe.map((r, n) => (
                <motion.li key={r} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + n * 0.25 }}>{r}</motion.li>
              ))}</ul>}
              {d.sotto && <p className="mt-4 text-lg text-white/80">{d.sotto}</p>}
            </div>
          </motion.div>
        </AnimatePresence>
        <button type="button" aria-label="Indietro" onClick={() => setI((x) => Math.max(0, x - 1))} className="absolute inset-y-0 left-0 w-1/3" />
        <button type="button" aria-label="Avanti" onClick={() => setI((x) => Math.min(lista.length - 1, x + 1))} className="absolute inset-y-0 right-0 w-2/3" />
      </div>

      <div className="flex flex-col gap-2 px-4 pt-3">
        {video.stato === 'registra' && (
          <p role="status" className="text-center text-sm text-white/70">{`Preparo il video… ${Math.round(video.p * 100)}% (tieni lo schermo acceso)`}</p>
        )}
        {video.stato === 'errore' && <p role="status" className="text-center text-sm text-fucsia">{video.testo}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => setI(0)} className="flex flex-1 items-center justify-center gap-2 rounded-full py-3 font-bold ring-1 ring-white/20"><RotateCcw size={18} aria-hidden /> Rivedi</button>
          <button type="button" onClick={() => void salva()} disabled={video.stato === 'registra'}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white py-3 font-bold text-notte disabled:opacity-50"><Download size={18} aria-hidden /> Salva il video</button>
        </div>
      </div>
    </div>
  )
}
