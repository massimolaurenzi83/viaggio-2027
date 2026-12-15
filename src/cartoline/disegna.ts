// Disegna la cartolina su una canvas e la restituisce come JPEG. Tutto sul telefono, senza internet.
import '@fontsource/caveat/700.css'
import { impagina, type Timbro } from './cartolina'

export type DatiCartolina = { timbro: Timbro; dataOra: string; messaggio: string; firma: string; colore: string }

const CARTA = '#FBF7EF', INCHIOSTRO = '#1E2A44'

/** Va a capo per stare in "larghezza"; al massimo "righe" righe (l'ultima si accorcia con …). */
function aCapo(ctx: CanvasRenderingContext2D, testo: string, larghezza: number, righe: number): string[] {
  const parole = testo.trim().split(/\s+/).filter(Boolean)
  const out: string[] = []
  let riga = ''
  for (const p of parole) {
    const prova = riga ? `${riga} ${p}` : p
    if (ctx.measureText(prova).width <= larghezza || !riga) riga = prova
    else { out.push(riga); riga = p }
  }
  if (riga) out.push(riga)
  if (out.length > righe) {
    const tagliate = out.slice(0, righe)
    let ultima = tagliate[righe - 1]
    while (ultima && ctx.measureText(ultima + '…').width > larghezza) ultima = ultima.slice(0, -1)
    tagliate[righe - 1] = ultima + '…'
    return tagliate
  }
  return out
}

/** Testo che si rimpicciolisce finché non sta nella larghezza. */
function testoAdatto(ctx: CanvasRenderingContext2D, testo: string, x: number, y: number, larghezza: number, dimensione: number, stile: string) {
  let d = dimensione
  do { ctx.font = `${stile} ${d}px system-ui, sans-serif`; d -= 2 } while (ctx.measureText(testo).width > larghezza && d > 12)
  ctx.fillText(testo, x, y)
}

function disegnaTimbro(ctx: CanvasRenderingContext2D, t: Timbro, cx: number, cy: number, colore: string) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.14)
  ctx.globalAlpha = 0.9
  ctx.strokeStyle = colore
  ctx.fillStyle = colore
  ctx.lineWidth = 7
  ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.stroke()
  ctx.lineWidth = 3
  ctx.setLineDash([10, 8])
  ctx.beginPath(); ctx.arc(0, 0, 132, 0, Math.PI * 2); ctx.stroke()
  ctx.setLineDash([])
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  testoAdatto(ctx, t.titolo.toUpperCase(), 0, -18, 230, 44, '900')
  testoAdatto(ctx, t.sotto, 0, 30, 220, 28, '600')
  ctx.font = '700 20px system-ui, sans-serif'
  ctx.fillText('★ VIAGGIO 2027 ★', 0, 78)
  ctx.restore()
}

export async function creaCartolina(foto: Blob, d: DatiCartolina): Promise<Blob> {
  const img = await createImageBitmap(foto, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  const c = document.createElement('canvas')
  try {
    const p = impagina(img.width, img.height)
    c.width = p.larghezza; c.height = p.altezza
    const ctx = c.getContext('2d')!
    try { await document.fonts.load('700 64px Caveat') } catch { /* senza font si usa quello di riserva */ }

    ctx.fillStyle = CARTA
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(img, p.taglio.x, p.taglio.y, p.taglio.w, p.taglio.h, p.foto.x, p.foto.y, p.foto.w, p.foto.h)

    // Messaggio e firma a mano, data e ora in piccolo.
    const s = p.striscia
    const larghezzaTesto = s.w - 380
    ctx.fillStyle = INCHIOSTRO
    ctx.textBaseline = 'top'
    ctx.font = '700 62px Caveat, cursive'
    const righe = d.messaggio.trim() ? aCapo(ctx, d.messaggio, larghezzaTesto, 2) : []
    righe.forEach((r, i) => ctx.fillText(r, s.x + 10, s.y + 6 + i * 66))
    ctx.fillStyle = d.colore
    ctx.font = '700 56px Caveat, cursive'
    ctx.fillText(`— ${d.firma}`, s.x + 10, s.y + 6 + Math.max(righe.length, 1) * 66 + (righe.length ? 0 : -66) + 4)
    ctx.fillStyle = '#6B7280'
    ctx.font = '500 26px system-ui, sans-serif'
    ctx.textBaseline = 'bottom'
    ctx.fillText(`${d.dataOra} · NYC × Mexico`, s.x + 10, s.y + s.h)

    disegnaTimbro(ctx, d.timbro, s.x + s.w - 170, s.y + 70, d.colore)

    return await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/jpeg', 0.88))
  } finally {
    img.close()
    c.width = 0; c.height = 0
  }
}
