import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Camera, Download, Send, Sparkles } from 'lucide-react'
import type { Partecipante } from '../lib/sessione'
import { useApiAlbum } from '../lib/ApiAlbumContext'
import { useItinerario } from '../lib/useItinerario'
import { giornoDellaFoto } from '../album/giorno'
import { dataOraLocale, LUOGHI_TIMBRO, luogoVicino, timbroPer } from '../cartoline/cartolina'
import { creaCartolina } from '../cartoline/disegna'
import Pagina from '../componenti/Pagina'
import TastoIndietro from '../componenti/TastoIndietro'
import TitoloGradiente from '../componenti/TitoloGradiente'
import Messaggio from '../componenti/Messaggio'

const posizione = (): Promise<{ lat: number; lng: number } | null> => {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((ok) => navigator.geolocation.getCurrentPosition(
    (p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => ok(null), { maximumAge: 120_000, timeout: 8000 },
  ))
}

/** "Manda una cartolina": foto + timbro del luogo + messaggio a mano, da condividere su WhatsApp; finisce anche nell'album. */
export default function Cartolina({ partecipante }: { partecipante: Partecipante }) {
  const album = useApiAlbum()
  const { impostazioni } = useItinerario()
  const [foto, setFoto] = useState<File | null>(null)
  const [slug, setSlug] = useState('')
  const [messaggio, setMessaggio] = useState('')
  const [cartolina, setCartolina] = useState<{ blob: Blob; url: string; quando: Date } | null>(null)
  const [lavoro, setLavoro] = useState(false)
  const [salvata, setSalvata] = useState(false)
  const [errore, setErrore] = useState<string | null>(null)

  // Con la posizione attiva in "Chi sei" si propone il luogo del catalogo più vicino.
  useEffect(() => {
    if (!partecipante.preferenze.posizione) return
    let vivo = true
    void posizione().then((qui) => { const l = qui && luogoVicino(qui); if (vivo && l) setSlug((s) => s || l.slug) })
    return () => { vivo = false }
  }, [partecipante.preferenze.posizione])

  useEffect(() => () => { if (cartolina) URL.revokeObjectURL(cartolina.url) }, [cartolina])

  const condivisione = typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function'
  const nomeFile = 'cartolina-viaggio-2027.jpg'

  async function crea() {
    if (!foto) return
    setLavoro(true); setErrore(null); setSalvata(false)
    try {
      const quando = new Date()
      const luogo = LUOGHI_TIMBRO.find((l) => l.slug === slug) ?? null
      const timbro = timbroPer(luogo, quando, impostazioni?.dataInizio ?? null)
      const blob = await creaCartolina(foto, {
        timbro, dataOra: dataOraLocale(quando, timbro.fuso), messaggio: messaggio.trim(), firma: partecipante.nome, colore: partecipante.colore,
      })
      setCartolina({ blob, url: URL.createObjectURL(blob), quando })
    } catch {
      setErrore('Non riesco a creare la cartolina con questa foto: provane un\'altra.')
    } finally { setLavoro(false) }
  }

  async function salvaNellAlbum() {
    if (!cartolina || salvata) return
    const g = giornoDellaFoto(cartolina.quando, impostazioni)
    const luogo = LUOGHI_TIMBRO.find((l) => l.slug === slug)
    try {
      await album.carica(cartolina.blob, { paese: g?.paese ?? luogo?.paese ?? null, giorno: g?.giorno ?? null, slug: luogo?.slug ?? null, scattataIl: cartolina.quando.toISOString() })
      setSalvata(true)
    } catch { setErrore('Cartolina mandata, ma non sono riuscito a salvarla nell\'album.') }
  }

  async function manda() {
    if (!cartolina) return
    const file = new File([cartolina.blob], nomeFile, { type: 'image/jpeg' })
    try {
      await navigator.share({ files: [file], title: 'Una cartolina dal viaggio' })
    } catch (e) {
      if ((e as { name?: string }).name !== 'AbortError') setErrore('Non riesco ad aprire la condivisione: scarica la cartolina e mandala tu.')
      return
    }
    await salvaNellAlbum()
  }

  return (
    <Pagina>
      <TastoIndietro to="/">Home</TastoIndietro>
      <TitoloGradiente className="mt-4 text-5xl">Manda una cartolina</TitoloGradiente>
      <p className="mt-2 text-white/70">Una foto, il timbro del posto e due righe a mano: arriva su WhatsApp come una cartolina vera.</p>

      <label className="mt-6 flex cursor-pointer items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-white/20 bg-superficie p-6 font-semibold">
        <Camera size={22} className="text-turchese" aria-hidden /> {foto ? `Foto scelta: ${foto.name}` : 'Scatta o scegli una foto'}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { setFoto(e.target.files?.[0] ?? null); setCartolina(null) }} />
      </label>

      <label htmlFor="timbro" className="mt-5 block text-sm font-semibold text-white/80">Timbro</label>
      <select id="timbro" value={slug} onChange={(e) => { setSlug(e.target.value); setCartolina(null) }}
        className="mt-1 w-full rounded-2xl border border-white/15 bg-superficie px-4 py-3 text-white">
        <option value="">Da casa (o in viaggio)</option>
        {LUOGHI_TIMBRO.map((l) => <option key={l.slug} value={l.slug}>{l.nome} · {l.paese === 'ny' ? 'New York' : 'Messico'}</option>)}
      </select>

      <label htmlFor="messaggio" className="mt-5 block text-sm font-semibold text-white/80">Il tuo messaggio</label>
      <textarea id="messaggio" value={messaggio} maxLength={80} rows={2} onChange={(e) => { setMessaggio(e.target.value); setCartolina(null) }}
        placeholder="Un saluto da qui!" className="mt-1 w-full rounded-2xl border border-white/15 bg-superficie px-4 py-3 text-white placeholder:text-white/40" />
      <p className="text-right text-xs text-white/50">{messaggio.length}/80</p>

      <button type="button" onClick={() => void crea()} disabled={!foto || lavoro}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-fucsia via-arancio to-turchese py-4 font-extrabold text-notte disabled:opacity-40">
        <Sparkles size={20} aria-hidden /> {lavoro ? 'Preparo la cartolina…' : 'Crea la cartolina'}
      </button>

      {errore && <Messaggio testo={errore} />}

      {cartolina && (
        <motion.section initial={{ opacity: 0, y: 20, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} className="mt-6">
          <img src={cartolina.url} alt="Anteprima della cartolina" className="w-full rounded-xl shadow-2xl ring-1 ring-white/10" />
          {condivisione ? (
            <button type="button" onClick={() => void manda()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-4 font-extrabold text-notte">
              <Send size={20} aria-hidden /> Manda
            </button>
          ) : (
            <a href={cartolina.url} download={nomeFile} onClick={() => void salvaNellAlbum()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white py-4 font-extrabold text-notte">
              <Download size={20} aria-hidden /> Scarica la cartolina
            </a>
          )}
          {salvata && <p className="mt-3 text-center text-sm text-turchese">Salvata anche nell'album del viaggio.</p>}
        </motion.section>
      )}
    </Pagina>
  )
}
