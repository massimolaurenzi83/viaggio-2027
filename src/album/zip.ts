// Archivio .zip "senza compressione" (le foto JPEG sono già compresse): basta e non servono librerie.
const TABELLA = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 }
  return t
})()
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = TABELLA[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export async function creaZip(file: { nome: string; dati: Blob }[]): Promise<Blob> {
  const parti: BlobPart[] = []
  const centrale: Uint8Array[] = []
  let posizione = 0
  for (const f of file) {
    const dati = new Uint8Array(await f.dati.arrayBuffer())
    const nome = new TextEncoder().encode(f.nome)
    const crc = crc32(dati)
    const locale = new Uint8Array(30 + nome.length)
    const l = new DataView(locale.buffer)
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true)
    l.setUint32(14, crc, true); l.setUint32(18, dati.length, true); l.setUint32(22, dati.length, true); l.setUint16(26, nome.length, true)
    locale.set(nome, 30)
    const voce = new Uint8Array(46 + nome.length)
    const c = new DataView(voce.buffer)
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true)
    c.setUint32(16, crc, true); c.setUint32(20, dati.length, true); c.setUint32(24, dati.length, true); c.setUint16(28, nome.length, true)
    c.setUint32(42, posizione, true)
    voce.set(nome, 46)
    parti.push(locale, dati); centrale.push(voce)
    posizione += locale.length + dati.length
  }
  const dimCentrale = centrale.reduce((n, v) => n + v.length, 0)
  const fine = new Uint8Array(22)
  const e = new DataView(fine.buffer)
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, file.length, true); e.setUint16(10, file.length, true)
  e.setUint32(12, dimCentrale, true); e.setUint32(16, posizione, true)
  return new Blob([...parti, ...centrale, fine] as BlobPart[], { type: 'application/zip' })
}
