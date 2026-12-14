import { describe, expect, it } from 'vitest'
import { creaZip, crc32 } from './zip'

describe('zip', () => {
  it('crc32 noto', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
  it('archivio valido senza compressione: intestazioni, nomi e fine archivio', async () => {
    const zip = await creaZip([{ nome: 'NY 1/foto.jpg', dati: new Blob(['ciao']) }, { nome: 'Altre/b.jpg', dati: new Blob(['xy']) }])
    const b = new Uint8Array(await zip.arrayBuffer())
    const v = new DataView(b.buffer)
    expect(v.getUint32(0, true)).toBe(0x04034b50)
    const fine = b.length - 22
    expect(v.getUint32(fine, true)).toBe(0x06054b50)
    expect(v.getUint16(fine + 10, true)).toBe(2)
    expect(new TextDecoder().decode(b)).toContain('NY 1/foto.jpg')
    expect(zip.type).toBe('application/zip')
  })
})
