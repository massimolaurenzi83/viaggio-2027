// Il filmato come video verticale (1080×1920) registrato nel browser: canvas + MediaRecorder.
import type { Diapositiva } from './diapositive'
import { avviaBrani, type Musica } from './musica'

export type MusicaVideo = { ctx: AudioContext; ordine: 'ny-mx' | 'mx-ny'; cambio: number }

const L = 1080, A = 1920
const NOTTE = '#0A0712', FUCSIA = '#FF4FA0', ARANCIO = '#FFB13B', TURCHESE = '#28E0C8'
const TITOLO = '"Anton", "Impact", sans-serif', TESTO = 'system-ui, sans-serif'

/** Il formato migliore che il telefono sa registrare (mp4 per WhatsApp su iPhone, webm su Android), o null. */
export function formatoVideo(): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype)) return null
  for (const t of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']) if (MediaRecorder.isTypeSupported(t)) return t
  return null
}

function aCapo(ctx: CanvasRenderingContext2D, testo: string, larghezza: number): string[] {
  const righe: string[] = []
  let r = ''
  for (const p of testo.split(' ')) {
    const prova = r ? `${r} ${p}` : p
    if (ctx.measureText(prova).width > larghezza && r) { righe.push(r); r = p } else r = prova
  }
  if (r) righe.push(r)
  return righe
}

function disegna(ctx: CanvasRenderingContext2D, d: Diapositiva, t: number, img?: CanvasImageSource) {
  const entrata = Math.min(1, t / 500)
  ctx.globalAlpha = 1
  ctx.fillStyle = NOTTE; ctx.fillRect(0, 0, L, A)
  if (img) {
    const w = (img as { width: number }).width, h = (img as { height: number }).height
    const k = Math.max(L / w, A / h) * (1 + t / 60000) // lento zoom
    ctx.globalAlpha = 0.9 * entrata
    ctx.drawImage(img, (L - w * k) / 2, (A - h * k) / 2, w * k, h * k)
    const g = ctx.createLinearGradient(0, A * 0.5, 0, A)
    g.addColorStop(0, 'rgba(10,7,18,0)'); g.addColorStop(1, 'rgba(10,7,18,0.95)')
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, L, A)
  } else {
    const g = ctx.createRadialGradient(L / 2, A * 0.35, 50, L / 2, A * 0.35, A * 0.8)
    g.addColorStop(0, d.colore ? `${d.colore}55` : 'rgba(255,79,160,0.35)'); g.addColorStop(1, 'rgba(10,7,18,0)')
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, A)
  }
  ctx.globalAlpha = entrata
  ctx.textAlign = 'center'
  const sale = (1 - entrata) * 60
  let y = img ? A * 0.72 : A * 0.38
  ctx.fillStyle = ARANCIO; ctx.font = `bold 54px ${TESTO}`
  for (const r of aCapo(ctx, d.titolo.toUpperCase(), L - 160)) { ctx.fillText(r, L / 2, y + sale); y += 70 }
  if (d.grande) {
    const g = ctx.createLinearGradient(0, 0, L, 0)
    g.addColorStop(0, FUCSIA); g.addColorStop(0.5, ARANCIO); g.addColorStop(1, TURCHESE)
    ctx.fillStyle = g; ctx.font = `150px ${TITOLO}`
    y += 140
    for (const r of aCapo(ctx, d.grande.toUpperCase(), L - 120)) { ctx.fillText(r, L / 2, y + sale); y += 160 }
  }
  ctx.fillStyle = '#ffffff'; ctx.font = `46px ${TESTO}`
  for (const r of d.righe ?? []) { y += 80; ctx.fillText(r, L / 2, y + sale) }
  if (d.sotto) { y += 70; for (const r of aCapo(ctx, d.sotto, L - 160)) { ctx.fillText(r, L / 2, y + sale); y += 60 } }
  ctx.globalAlpha = 0.5; ctx.font = `bold 34px ${TESTO}`; ctx.fillText('VIAGGIO 2027', L / 2, A - 90)
  ctx.globalAlpha = 1
}

/**
 * Registra tutte le diapositive in tempo reale (~1 minuto) e restituisce il video.
 * Si ferma (con errore) se si annulla o se l'app va in background: il telefono smetterebbe di disegnare e il video verrebbe monco.
 */
export async function registraVideo(lista: Diapositiva[], immagini: Record<string, CanvasImageSource>, avanzamento: (p: number) => void, segnale?: AbortSignal, musica?: MusicaVideo): Promise<Blob> {
  const tipo = formatoVideo()
  if (!tipo) throw new Error('video non supportato')
  await document.fonts?.load(`150px ${TITOLO}`).catch(() => {})
  const c = document.createElement('canvas')
  c.width = L; c.height = A
  const ctx = c.getContext('2d')!
  const totale = lista.reduce((n, d) => n + d.durata, 0)
  // Con la musica: i due brani suonano in una traccia audio che si unisce al video. Se non si caricano, il video resta muto.
  let suono: Musica | null = null
  let flusso: MediaStream = c.captureStream(30)
  if (musica) {
    const uscita = musica.ctx.createMediaStreamDestination()
    suono = await avviaBrani(musica.ctx, musica.ordine, musica.cambio, totale, 0, uscita).catch(() => null)
    if (suono) flusso = new MediaStream([...flusso.getVideoTracks(), ...uscita.stream.getAudioTracks()])
  }
  const rec = new MediaRecorder(flusso, { mimeType: tipo, videoBitsPerSecond: 4_000_000 })
  const pezzi: Blob[] = []
  rec.ondataavailable = (e) => { if (e.data.size) pezzi.push(e.data) }
  const fine = new Promise<void>((ok) => { rec.onstop = () => ok() })
  rec.start(1000)
  const inizio = performance.now()
  let interrotto: Error | null = null
  const nascosta = () => { if (document.hidden) interrotto = new Error('Video interrotto: tieni l\'app aperta e lo schermo acceso fino alla fine.') }
  const annulla = () => { interrotto = new DOMException('annullato', 'AbortError') }
  document.addEventListener('visibilitychange', nascosta)
  segnale?.addEventListener('abort', annulla)
  let ultimo = -1
  await new Promise<void>((ok) => {
    const passo = () => {
      const t = performance.now() - inizio
      if (interrotto || t >= totale) { ok(); return }
      let resto = t, i = 0
      while (i < lista.length - 1 && resto >= lista[i].durata) resto -= lista[i++].durata
      const d = lista[i]
      disegna(ctx, d, resto, d.foto ? immagini[d.foto.percorso] : undefined)
      const p = Math.floor((t / totale) * 100)
      if (p !== ultimo) { ultimo = p; avanzamento(p / 100) }
      requestAnimationFrame(passo)
    }
    requestAnimationFrame(passo)
  })
  document.removeEventListener('visibilitychange', nascosta)
  segnale?.removeEventListener('abort', annulla)
  rec.stop()
  suono?.ferma()
  await fine
  c.width = 0; c.height = 0
  if (interrotto) throw interrotto
  return new Blob(pezzi, { type: tipo.split(';')[0] })
}
