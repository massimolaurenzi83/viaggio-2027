import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Heart, ImagePlus, Trash2, X } from 'lucide-react'
import { luogoPerSlug } from '../contenuti/catalogo'
import type { Paese } from '../contenuti/tipi'
import { useAlbum, useApiAlbum } from '../lib/ApiAlbumContext'
import { useApiGiochi, useGiochi } from '../lib/ApiGiochiContext'
import { useItinerario } from '../lib/useItinerario'
import { useSessione } from '../lib/SessioneContext'
import { ErroreFoto, riduciFoto } from '../lib/immagini'
import { giornoDellaFoto } from '../album/giorno'
import { accodaOriginale, inviaOriginali } from '../album/coda'
import { creaZip } from '../album/zip'
import Pagina from '../componenti/Pagina'
import TitoloGradiente from '../componenti/TitoloGradiente'
import { avvisaRete } from '../lib/avvisoRete'

type Voce = {
  chiave: string; id: string; autore: string; percorso: string; sfida: boolean
  paese: Paese | null; giorno: number | null; slug: string | null; quando: string | null; cuori: string[]
}
const SIGLA: Record<Paese, string> = { ny: 'NY', mx: 'MX' }
const NOME_PAESE: Record<Paese, string> = { ny: 'New York', mx: 'Messico' }
const gruppo = (v: Pick<Voce, 'paese' | 'giorno'>) => (v.paese && v.giorno ? `${v.paese}-${v.giorno}` : 'altre')

/** Album condiviso: foto di tutti per giorno, foto delle sfide comprese; cuori; caricamento multiplo. */
export default function Album() {
  const io = useSessione().partecipante
  const api = useApiAlbum()
  const apiGiochi = useApiGiochi()
  const { foto, pronto, errore, ricarica } = useAlbum()
  const { stato } = useGiochi()
  const { impostazioni } = useItinerario()
  const [filtro, setFiltro] = useState('tutte')
  const [link, setLink] = useState<Record<string, string>>({})
  // La foto aperta si ricorda per chiave: se arriva una foto nuova l'elenco si riordina, ma la foto sotto il dito resta la stessa.
  const [apertaChiave, setApertaChiave] = useState<string | null>(null)
  const [carico, setCarico] = useState<{ fatte: number; totale: number; errori: number; formato: number } | null>(null)
  const nome = (id: string) => stato.punteggi.find((p) => p.id === id)?.nome ?? '?'

  const voci: Voce[] = useMemo(() => [
    ...foto.map((f) => ({ chiave: f.id, id: f.id, autore: f.autore, percorso: f.percorso, sfida: false, paese: f.paese, giorno: f.giorno, slug: f.slug, quando: f.scattataIl, cuori: f.cuori })),
    ...stato.sfide.map((s) => {
      const g = giornoDellaFoto(new Date(s.il), impostazioni)
      return { chiave: `s-${s.id}`, id: s.id, autore: s.partecipante, percorso: s.foto, sfida: true, paese: g?.paese ?? null, giorno: g?.giorno ?? null, slug: s.slug, quando: s.il, cuori: s.cuori }
    }),
  ].sort((a, b) => (b.quando ?? '').localeCompare(a.quando ?? '')), [foto, stato.sfide, impostazioni])

  // Link temporanei alle immagini (bucket privati): album a blocchi, sfide una per una.
  useEffect(() => {
    const mancanti = voci.filter((v) => !link[v.chiave])
    if (!mancanti.length) return
    const album = mancanti.filter((v) => !v.sfida)
    void api.links(album.map((v) => v.percorso)).then((m) =>
      setLink((l) => ({ ...l, ...Object.fromEntries(album.filter((v) => m[v.percorso]).map((v) => [v.chiave, m[v.percorso]])) }))).catch(() => {})
    for (const v of mancanti.filter((x) => x.sfida)) void apiGiochi.linkFoto(v.percorso).then((u) => setLink((l) => ({ ...l, [v.chiave]: u }))).catch(() => {})
  }, [voci]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void inviaOriginali(api).catch(() => {}) }, [api])

  const gruppi = useMemo(() => {
    const conta = new Map<string, number>()
    for (const v of voci) conta.set(gruppo(v), (conta.get(gruppo(v)) ?? 0) + 1)
    const ordine = [...conta.keys()].filter((k) => k !== 'altre').sort((a, b) => {
      const [pa, ga] = a.split('-'), [pb, gb] = b.split('-')
      return pa === pb ? Number(ga) - Number(gb) : pa === (impostazioni?.ordine === 'mx-ny' ? 'mx' : 'ny') ? -1 : 1
    })
    return [
      { chiave: 'tutte', nome: `Tutte (${voci.length})` },
      ...ordine.map((k) => ({ chiave: k, nome: `${SIGLA[k.split('-')[0] as Paese]} ${k.split('-')[1]} (${conta.get(k)})` })),
      ...(conta.has('altre') ? [{ chiave: 'altre', nome: `Altre (${conta.get('altre')})` }] : []),
    ]
  }, [voci, impostazioni])
  const visibili = filtro === 'tutte' ? voci : voci.filter((v) => gruppo(v) === filtro)
  const aperta = apertaChiave === null ? -1 : visibili.findIndex((v) => v.chiave === apertaChiave)
  const corrente = aperta >= 0 ? visibili[aperta] : null
  const setAperta = (i: number | null) => setApertaChiave(i === null ? null : visibili[i]?.chiave ?? null)

  async function carica(files: FileList | null) {
    const lista = [...(files ?? [])].filter((f) => f.type.startsWith('image/'))
    if (!lista.length) return
    setCarico({ fatte: 0, totale: lista.length, errori: 0, formato: 0 })
    for (const f of lista) {
      try {
        const scatto = new Date(f.lastModified)
        const g = giornoDellaFoto(scatto, impostazioni)
        const id = await api.carica(await riduciFoto(f), { paese: g?.paese ?? null, giorno: g?.giorno ?? null, slug: null, scattataIl: Number.isNaN(scatto.getTime()) ? null : scatto.toISOString() })
        await accodaOriginale(id, f).catch(() => {})
        setCarico((c) => c && { ...c, fatte: c.fatte + 1 })
      } catch (e) {
        setCarico((c) => c && (e instanceof ErroreFoto ? { ...c, formato: c.formato + 1 } : { ...c, errori: c.errori + 1 }))
      }
    }
    void ricarica()
    void inviaOriginali(api).catch(() => {})
  }

  const [archivio, setArchivio] = useState<string | null>(null)
  async function scarica() {
    setArchivio('Preparo l\'archivio…')
    try {
      // Link nuovi adesso (quelli della pagina scadono dopo un'ora); una foto alla volta per non esaurire la memoria del telefono.
      const album = voci.filter((v) => !v.sfida)
      const mappa = await api.links(album.map((v) => v.percorso))
      const file: { nome: string; dati: Blob }[] = []
      let mancanti = 0
      for (const [i, v] of voci.entries()) {
        try {
          const url = v.sfida ? await apiGiochi.linkFoto(v.percorso) : mappa[v.percorso]
          if (!url) { mancanti++; continue }
          const r = await fetch(url)
          if (!r.ok) { mancanti++; continue }
          file.push({
            nome: `${v.paese && v.giorno ? `${NOME_PAESE[v.paese]} giorno ${v.giorno}` : 'Altre'}/${String(i + 1).padStart(2, '0')}-${nome(v.autore)}${v.sfida ? '-sfida' : ''}.jpg`,
            dati: await r.blob(),
          })
          setArchivio(`Preparo l'archivio… ${i + 1} di ${voci.length}`)
        } catch { mancanti++ }
      }
      if (!file.length) throw new Error('nessuna foto')
      const url = URL.createObjectURL(await creaZip(file))
      const a = document.createElement('a')
      a.href = url; a.download = 'album-viaggio-2027.zip'; a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setArchivio(mancanti ? `Archivio pronto, ma ${mancanti} foto non sono arrivate: riprova con una rete migliore.` : null)
    } catch {
      setArchivio('Archivio non riuscito: serve la rete, riprova.')
    }
  }

  async function cuore(v: Voce) {
    await (v.sfida ? apiGiochi.cuoreSfida(v.id) : api.cuore(v.id)).catch(avvisaRete)
    void ricarica()
  }

  return (
    <Pagina>
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-white/60"><ArrowLeft size={16} aria-hidden /> Home</Link>
      <TitoloGradiente className="mt-4 text-6xl">Album</TitoloGradiente>

      <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia to-arancio py-3 font-extrabold text-notte">
        <ImagePlus size={18} aria-hidden /> Carica foto
        <input type="file" accept="image/*" multiple className="sr-only" aria-label="Carica foto" onChange={(e) => { void carica(e.target.files); e.target.value = '' }} />
      </label>
      {carico && (
        <p role="status" className="mt-2 text-center text-sm text-white/70">
          {carico.fatte + carico.errori + carico.formato < carico.totale ? `Carico ${carico.fatte + carico.errori + carico.formato + 1} di ${carico.totale}…` : `${carico.fatte} foto caricate`}
          {carico.errori > 0 && <span className="text-fucsia"> · {carico.errori} non riuscite: serve la rete</span>}
          {carico.formato > 0 && <span className="text-fucsia"> · {carico.formato} troppo grandi o in un formato non supportato (prova a farne uno screenshot)</span>}
        </p>
      )}

      {errore && <p role="alert" className="mt-4 text-sm text-fucsia">Album non disponibile: controlla la rete.</p>}
      {pronto && (
        <>
          <div role="radiogroup" aria-label="Quali foto" className="mt-5 flex gap-2 overflow-x-auto pb-1">
            {gruppi.map((g) => (
              <button key={g.chiave} type="button" role="radio" aria-checked={filtro === g.chiave} onClick={() => { setFiltro(g.chiave); setAperta(null) }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-bold ${filtro === g.chiave ? 'bg-white text-notte' : 'ring-1 ring-white/20'}`}>{g.nome}</button>
            ))}
          </div>
          {voci.length > 0 && (
            <button type="button" onClick={() => void scarica()} disabled={!!archivio?.startsWith('Preparo')} className="mt-3 flex items-center gap-2 text-sm font-semibold text-turchese">
              <Download size={16} aria-hidden /> Scarica l'album ({voci.length} foto)
            </button>
          )}
          {archivio && <p role="status" className="mt-1 text-sm text-white/60">{archivio}</p>}
          {!voci.length && <p className="mt-8 text-center text-white/50">Ancora nessuna foto: caricate le prime!</p>}
          <div className="mt-4 grid grid-cols-3 gap-1.5">
            {visibili.map((v, i) => (
              <button key={v.chiave} type="button" onClick={() => setAperta(i)} aria-label={`Apri la foto ${v.sfida ? 'della sfida ' : ''}di ${nome(v.autore)}`}
                className="relative aspect-square overflow-hidden rounded-xl bg-white/5">
                {link[v.chiave] && <img src={link[v.chiave]} alt="" loading="lazy" className="size-full object-cover" />}
                {v.sfida && <span className="absolute left-1 top-1 rounded-full bg-fucsia px-1.5 text-[9px] font-bold text-notte">SFIDA</span>}
                {v.cuori.length > 0 && <span className="absolute bottom-1 right-1 flex items-center gap-0.5 rounded-full bg-notte/70 px-1.5 text-[10px]"><Heart size={10} fill="currentColor" aria-hidden />{v.cuori.length}</span>}
              </button>
            ))}
          </div>
        </>
      )}

      <AnimatePresence>
        {corrente && (
          <motion.div role="dialog" aria-label="Foto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col bg-black/95 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
            <div className="flex items-center justify-between px-4">
              <span className="text-sm"><b>{nome(corrente.autore)}</b>{corrente.slug && <span className="text-white/60"> · {luogoPerSlug(corrente.slug)?.nome ?? corrente.slug}</span>}</span>
              <button type="button" onClick={() => setAperta(null)} aria-label="Chiudi" className="p-2"><X /></button>
            </div>
            <div className="relative flex flex-1 items-center justify-center">
              {link[corrente.chiave] && <motion.img key={corrente.chiave} initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} src={link[corrente.chiave]} alt={`Foto di ${nome(corrente.autore)}`} className="max-h-full max-w-full object-contain" />}
              {aperta > 0 && <button type="button" onClick={() => setAperta(aperta - 1)} aria-label="Foto precedente" className="absolute left-2 rounded-full bg-white/10 p-2"><ChevronLeft /></button>}
              {aperta < visibili.length - 1 && <button type="button" onClick={() => setAperta(aperta + 1)} aria-label="Foto successiva" className="absolute right-2 rounded-full bg-white/10 p-2"><ChevronRight /></button>}
            </div>
            <div className="flex items-center justify-center gap-6 px-4 pt-3">
              {corrente.autore === io?.id ? (
                <span className="flex items-center gap-1 text-white/60"><Heart size={20} aria-hidden /> {corrente.cuori.length}</span>
              ) : (
                <button type="button" onClick={() => void cuore(corrente)} aria-label={corrente.cuori.includes(io?.id ?? '') ? 'Togli il cuore' : 'Metti il cuore'}
                  className={`flex items-center gap-1 text-lg ${corrente.cuori.includes(io?.id ?? '') ? 'text-fucsia' : ''}`}>
                  <Heart size={24} fill={corrente.cuori.includes(io?.id ?? '') ? 'currentColor' : 'none'} aria-hidden /> {corrente.cuori.length}
                </button>
              )}
              {!corrente.sfida && (corrente.autore === io?.id || io?.isAdmin) && (
                <button type="button" aria-label="Togli la foto" className="flex items-center gap-1 text-sm text-white/60"
                  onClick={() => { if (window.confirm(`Togliere dall'album, per tutti, questa foto di ${nome(corrente.autore)}?`)) void api.togli(corrente).then(() => { setAperta(null); return ricarica() }).catch(avvisaRete) }}>
                  <Trash2 size={18} aria-hidden /> Togli
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Pagina>
  )
}
