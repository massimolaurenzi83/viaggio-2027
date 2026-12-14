// Copia in ESM puro di src/lib/codici.ts per lo script dei link (Node senza dipendenze).
// Tenere allineate: src/lib/codici.test.ts verifica entrambe le versioni.
export const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const LUNGHEZZA = 8

const casuale = (n) => crypto.getRandomValues(new Uint8Array(n))

export function generaCodice(random = casuale) {
  return Array.from(random(LUNGHEZZA), (b) => ALFABETO[b % ALFABETO.length]).join('')
}

export function normalizzaCodice(input) {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function estraiCodice(input) {
  const daLink = input.match(/#\/invito\/([^/?#\s]+)/)
  const codice = normalizzaCodice(daLink ? daLink[1] : input)
  if (codice.length !== LUNGHEZZA) return null
  return [...codice].every((c) => ALFABETO.includes(c)) ? codice : null
}

export function formattaCodice(codice) {
  return `${codice.slice(0, 4)}-${codice.slice(4)}`
}

export function linkInvito(appUrl, codice) {
  return `${appUrl.replace(/#.*$/, '')}#/invito/${codice}`
}
