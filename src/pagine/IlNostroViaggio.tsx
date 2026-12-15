import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, RotateCcw, Share2, Volume2, VolumeX, X } from 'lucide-react'
import { luogoPerSlug } from '../contenuti/catalogo'
import { useItinerario } from '../lib/useItinerario'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { useAlbum, useApiAlbum } from '../lib/ApiAlbumContext'
import { statistiche } from '../riepilogo/statistiche'
import { diapositive } from '../riepilogo/diapositive'
import { formatoVideo, registraVideo } from '../riepilogo/video'
import { avviaBrani, momentoCambio, type Musica } from '../riepilogo/musica'

const CHIAVE_MUSICA = 'viaggio-2027:musica'
type FinestraAudio = Window & { webkitAudioContext?: typeof AudioContext }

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
  const [video, setVideo] = useState<{ stato: 'pronto' | 'registra' | 'fatto' | 'errore'; p: number; testo?: string; file?: File }>({ stato: 'pronto', p: 0 })
  const annulla = useRef<AbortController | null>(null)
  // Uscendo dalla pagina la registrazione si ferma (niente canvas e registratore lasciati accesi).
  useEffect(() => () => annulla.current?.abort(), [])
  const d = lista[Math.min(i, lista.length - 1)]

  // Musica: Rhapsody in Blue per New York, Cielito Lindo per il Messico, con dissolvenza al cambio di paese.
  // L'iPhone fa partire l'audio solo dopo un tocco: parte al primo tocco sulla pagina, salvo muto scelto prima.
  const ordine = impostazioni?.ordine ?? 'ny-mx'
  const totale = useMemo(() => lista.reduce((n, x) => n + x.durata, 0), [lista])
  const cambio = useMemo(() => momentoCambio(lista, ordine), [lista, ordine])
  const inizioDi = (n: number) => lista.slice(0, n).reduce((t, x) => t + x.durata, 0)
  const [muto, setMuto] = useState(() => { try { return localStorage.getItem(CHIAVE_MUSICA) === 'no' } catch { return false } })
  const [suona, setSuona] = useState(false)
  const audio = useRef<{ ctx: AudioContext | null; musica: Musica | null; avvio: boolean }>({ ctx: null, musica: null, avvio: false })
  const posizione = useRef(i)
  posizione.current = i
  function contesto(): AudioContext | null {
    const C = window.AudioContext ?? (window as FinestraAudio).webkitAudioContext
    if (!C) return null
    audio.current.ctx ??= new C()
    void audio.current.ctx.resume?.()
    return audio.current.ctx
  }
  function avviaMusica() {
    if (audio.current.musica || audio.current.avvio) return
    const ctx = contesto()
    if (!ctx) return
    audio.current.avvio = true
    avviaBrani(ctx, ordine, cambio, totale, inizioDi(posizione.current), ctx.destination)
      .then((m) => { audio.current.musica = m; m.sposta(inizioDi(posizione.current)); setSuona(true) }, () => {})
      .finally(() => { audio.current.avvio = false })
  }
  function fermaMusica() { audio.current.musica?.ferma(); audio.current.musica = null; setSuona(false) }
  function cambiaMuto() {
    const togli = suona || !!audio.current.musica
    try { localStorage.setItem(CHIAVE_MUSICA, togli ? 'no' : 'si') } catch { /* niente */ }
    setMuto(togli)
    if (togli) fermaMusica(); else avviaMusica()
  }
  useEffect(() => { audio.current.musica?.sposta(inizioDi(i)) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { const a = audio.current; a.musica?.ferma(); void a.ctx?.close?.() }, [])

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
    // Il contesto audio va creato qui, dentro il tocco; la musica dal vivo si ferma, il video ha la sua.
    const ctx = muto ? null : contesto()
    fermaMusica()
    if (!formatoVideo()) { setVideo({ stato: 'errore', p: 0, testo: 'Salvataggio come video non disponibile su questo telefono: guardatelo qui o fate una registrazione dello schermo.' }); return }
    const ac = new AbortController()
    annulla.current = ac
    setVideo({ stato: 'registra', p: 0 })
    try {
      const immagini: Record<string, HTMLImageElement> = {}
      let mancanti = 0
      await Promise.all(lista.flatMap((x) => (x.foto && link[x.foto.percorso] ? [x.foto.percorso] : [])).map(async (p) => {
        const img = new Image(); img.crossOrigin = 'anonymous'; img.src = link[p]
        try { await img.decode(); immagini[p] = img } catch { mancanti++ }
      }))
      const blob = await registraVideo(lista, immagini, (p) => setVideo((v) => (v.stato === 'registra' ? { stato: 'registra', p } : v)), ac.signal, ctx ? { ctx, ordine, cambio } : undefined)
      const file = new File([blob], `il-nostro-viaggio-2027.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: blob.type })
      // La condivisione parte da un nuovo tocco: Safari la rifiuta se arriva un minuto dopo quello su "Salva".
      setVideo({ stato: 'fatto', p: 1, file, testo: mancanti ? `Video pronto, ma ${mancanti} foto non si sono caricate: serve la rete.` : undefined })
    } catch (e) {
      if ((e as Error).name === 'AbortError') { setVideo({ stato: 'pronto', p: 0 }); return }
      setVideo({ stato: 'errore', p: 0, testo: (e as Error).message.startsWith('Video interrotto') ? (e as Error).message : 'Video non riuscito: riprova con lo schermo acceso e la pagina aperta.' })
    } finally {
      if (annulla.current === ac) annulla.current = null
    }
  }

  function scarica(file: File) {
    const u = URL.createObjectURL(file)
    const a = document.createElement('a'); a.href = u; a.download = file.name; a.click()
    setTimeout(() => URL.revokeObjectURL(u), 60_000)
  }

  async function condividi(file: File) {
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
    }
    scarica(file)
  }

  if (!d) return null
  const img = d.foto ? link[d.foto.percorso] : undefined
  return (
    <div onPointerDown={() => { if (!muto && video.stato !== 'registra') avviaMusica() }} className="fixed inset-0 flex flex-col overflow-hidden bg-notte pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex gap-1 px-3" aria-hidden>
        {lista.map((x, n) => (
          <span key={n} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
            <motion.span className="block h-full bg-white" initial={false}
              animate={{ width: n < i ? '100%' : n === i && automatico ? '100%' : '0%' }}
              transition={{ duration: n === i && automatico ? x.durata / 1000 : 0, ease: 'linear' }} />
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-end gap-1 px-3">
        <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={cambiaMuto} aria-label={suona ? 'Togli la musica' : 'Metti la musica'} className="p-2">
          {suona ? <Volume2 /> : <VolumeX className="text-white/60" />}
        </button>
        <Link to="/" aria-label="Chiudi" className="p-2"><X /></Link>
      </div>

      <div className="relative flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}
            className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            {img && <img src={img} crossOrigin="anonymous" alt="" className="absolute inset-0 size-full object-cover opacity-80" />}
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
          <div className="flex items-center justify-center gap-3">
            <p role="status" className="text-center text-sm text-white/70">{`Preparo il video… ${Math.floor(video.p * 4) * 25}% (tieni l'app aperta)`}</p>
            <button type="button" onClick={() => annulla.current?.abort()} aria-label="Annulla il video" className="rounded-full px-3 py-1 text-sm ring-1 ring-white/30">Annulla</button>
          </div>
        )}
        {video.stato === 'fatto' && video.file && (
          <>
            {video.testo && <p role="status" className="text-center text-sm text-arancio">{video.testo}</p>}
            <button type="button" onClick={() => void condividi(video.file!)}
              className="flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia via-arancio to-turchese py-3 font-bold text-notte"><Share2 size={18} aria-hidden /> Condividi o salva il video</button>
          </>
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
