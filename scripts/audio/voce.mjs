// Funzioni pure per generare le audioguide (provate in voce.test.ts).
import { createHash } from 'node:crypto'

/** Impronta di testo + voce: se cambia uno dei due, l'MP3 va rifatto. */
export const hashTesto = (testo, voce) => createHash('sha256').update(`${voce}\n${testo}`).digest('hex').slice(0, 16)

export const daRigenerare = (indice, chiave, hash) => indice[chiave]?.hash !== hash

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** SSML per Azure: ritmo appena più calmo, come un'audioguida. */
export const ssml = (testo, voce) =>
  `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="it-IT"><voice name="${voce}"><prosody rate="-4%">${esc(testo)}</prosody></voice></speak>`

/** Divide un testo in pezzi lunghi al massimo `max` caratteri, tagliando solo tra una frase e l'altra. */
export function pezzi(testo, max) {
  const frasi = testo.split(/(?<=[.!?…])\s+/)
  const out = []
  let cur = ''
  for (const f of frasi) {
    const prova = cur ? `${cur} ${f}` : f
    if (prova.length > max && cur) { out.push(cur); cur = f } else cur = prova
  }
  if (cur) out.push(cur)
  return out
}
