/**
 * Codici d'invito personali: 8 caratteri senza lettere ambigue (niente I, O, 0, 1),
 * mostrati come XXXX-XXXX. Una copia identica in ESM puro sta in scripts/lib/codici.mjs.
 */
export const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const LUNGHEZZA = 8

const casuale = (n: number) => crypto.getRandomValues(new Uint8Array(n))

/** 256 è multiplo di 32: byte % 32 dà indici senza distorsione. */
export function generaCodice(random: (n: number) => Uint8Array = casuale): string {
  return Array.from(random(LUNGHEZZA), (b) => ALFABETO[b % ALFABETO.length]).join('')
}

export function normalizzaCodice(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function estraiCodice(input: string): string | null {
  const daLink = input.match(/#\/invito\/([^/?#\s]+)/)
  const codice = normalizzaCodice(daLink ? daLink[1] : input)
  if (codice.length !== LUNGHEZZA) return null
  return [...codice].every((c) => ALFABETO.includes(c)) ? codice : null
}

export function formattaCodice(codice: string): string {
  return `${codice.slice(0, 4)}-${codice.slice(4)}`
}

export function linkInvito(appUrl: string, codice: string): string {
  return `${appUrl.replace(/#.*$/, '')}#/invito/${codice}`
}
