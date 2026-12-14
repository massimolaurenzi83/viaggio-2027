/** Riduce una foto a 1600 px sul lato lungo, JPEG 85% (~300 KB). Se il browser non riesce, restituisce il file com'è. */
export async function riduciFoto(f: Blob, lato = 1600): Promise<Blob> {
  try {
    const img = await createImageBitmap(f)
    const k = Math.min(1, lato / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/jpeg', 0.85))
  } catch {
    return f
  }
}
