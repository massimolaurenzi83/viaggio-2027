// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Server } from 'node:http'
// @ts-expect-error modulo JS senza tipi
import { creaServer } from './server.mjs'

let srv: Server | null = null
let cartella = ''
afterEach(() => { srv?.close(); srv = null; if (cartella) rmSync(cartella, { recursive: true, force: true }) })

async function avvia(opzioni: Record<string, unknown> = {}) {
  cartella = mkdtempSync(join(tmpdir(), 'album-'))
  srv = creaServer({ cartella, verifica: async (t: string, foto: string) => t === 'buono' && foto === id, origini: ['https://app.esempio'], spazioLibero: async () => 500 * 1024 ** 3, ...opzioni })
  await new Promise<void>((ok) => srv!.listen(0, ok))
  return `http://127.0.0.1:${(srv!.address() as { port: number }).port}`
}
const id = '3f2b8c1e-0000-4000-8000-000000000001'
const altro = '3f2b8c1e-0000-4000-8000-000000000002'

describe('servizio originali sull\'HP', () => {
  it('salva l\'originale con un token valido; la seconda volta risponde 409', async () => {
    const u = await avvia()
    const r = await fetch(`${u}/originali/${id}`, { method: 'POST', body: 'foto', headers: { Authorization: 'Bearer buono', 'Content-Type': 'image/heic' } })
    expect(r.status).toBe(201)
    expect(readdirSync(cartella)).toEqual([`${id}.heic`])
    expect((await fetch(`${u}/originali/${id}`, { method: 'POST', body: 'foto', headers: { Authorization: 'Bearer buono', 'Content-Type': 'image/heic' } })).status).toBe(409)
  })
  it('senza token valido o con un id strano rifiuta e non scrive nulla', async () => {
    const u = await avvia()
    expect((await fetch(`${u}/originali/${id}`, { method: 'POST', body: 'x', headers: { Authorization: 'Bearer cattivo' } })).status).toBe(403)
    expect((await fetch(`${u}/originali/${id}`, { method: 'POST', body: 'x' })).status).toBe(401)
    expect((await fetch(`${u}/originali/..%2F..%2Fetc`, { method: 'POST', body: 'x', headers: { Authorization: 'Bearer buono' } })).status).toBe(404)
    expect(readdirSync(cartella)).toEqual([])
  })
  it('una foto che non esiste nell\'album (o non è sua) viene rifiutata', async () => {
    const u = await avvia()
    expect((await fetch(`${u}/originali/${altro}`, { method: 'POST', body: 'x', headers: { Authorization: 'Bearer buono' } })).status).toBe(403)
    expect(readdirSync(cartella)).toEqual([])
  })

  it('oltre il limite interrompe anche senza content-length (invio a pezzi) e non lascia file', async () => {
    const u = await avvia({ massimo: 10 })
    const pezzi = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('x'.repeat(8))); c.enqueue(new TextEncoder().encode('y'.repeat(8))); c.close() } })
    const r = await fetch(`${u}/originali/${id}`, { method: 'POST', body: pezzi, duplex: 'half', headers: { Authorization: 'Bearer buono' } } as RequestInit)
    expect(r.status).toBe(413)
    expect(readdirSync(cartella)).toEqual([])
  })

  it('disco quasi pieno: rifiuta prima di scrivere', async () => {
    const u = await avvia({ spazioLibero: async () => 100 * 1024 * 1024 })
    expect((await fetch(`${u}/originali/${id}`, { method: 'POST', body: 'x', headers: { Authorization: 'Bearer buono' } })).status).toBe(507)
  })

  it('risponde alla verifica preliminare del browser (CORS) solo per l\'app', async () => {
    const u = await avvia()
    const r = await fetch(`${u}/originali/${id}`, { method: 'OPTIONS', headers: { Origin: 'https://app.esempio' } })
    expect(r.status).toBe(204)
    expect(r.headers.get('access-control-allow-origin')).toBe('https://app.esempio')
  })
})
