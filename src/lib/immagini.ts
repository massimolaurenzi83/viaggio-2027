export class ErroreFoto extends Error { name = 'ErroreFoto' }
const MASSIMO_ORIGINALE = 5 * 1024 * 1024

/**
 * Riduce una foto a 1600 px sul lato lungo, JPEG 85% (~300 KB), liberando subito la memoria (iPhone ha poca memoria per le canvas).
 * Se il browser non riesce a ridurla si usa il file com'è solo se è già un JPEG piccolo; altrimenti ErroreFoto.
 */
export async function riduciFoto(f: Blob, lato = 1600): Promise<Blob> {
  let img: ImageBitmap | null = null
  const c = document.createElement('canvas')
  try {
    img = await createImageBitmap(f)
    const k = Math.min(1, lato / Math.max(img.width, img.height))
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/jpeg', 0.85))
  } catch {
    if (f.type === 'image/jpeg' && f.size <= MASSIMO_ORIGINALE) return f
    throw new ErroreFoto('foto troppo grande o formato non supportato')
  } finally {
    img?.close()
    c.width = 0; c.height = 0
  }
}
