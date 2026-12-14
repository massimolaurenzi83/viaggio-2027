// Controlli dei dati delle prenotazioni. Ogni validatore restituisce il valore normalizzato,
// oppure un errore (blocca "Avanti") o un avviso (si può andare avanti lo stesso).
export type Esito = { valore: string; errore?: string; avviso?: string }

export type Finestra = { da: string; a: string }
const giorno = 86_400_000
const iso = (d: Date) => d.toISOString().slice(0, 10)
export const dataItaliana = (s: string) => s.split('-').reverse().join('/')

/** Date accettate senza avviso: da 2 giorni prima della partenza a 16 giorni dopo. */
export function finestraViaggio(dataInizio: string): Finestra {
  const t = new Date(`${dataInizio}T12:00:00Z`).getTime()
  return { da: iso(new Date(t - 2 * giorno)), a: iso(new Date(t + 16 * giorno)) }
}

export function testo(s: string, facoltativo = false): Esito {
  const valore = s.trim()
  return !valore && !facoltativo ? { valore, errore: 'Scrivi qualcosa per andare avanti' } : { valore }
}

export function pnr(s: string): Esito {
  const valore = s.replace(/\s+/g, '').toUpperCase()
  return /^[A-Z0-9]{6}$/.test(valore) ? { valore } : { valore, errore: 'Il codice di prenotazione ha 6 caratteri, lettere e numeri' }
}

export function codiceVolo(s: string): Esito {
  const valore = s.replace(/\s+/g, '').toUpperCase()
  return /^([A-Z]{2}|[A-Z][0-9]|[0-9][A-Z])[0-9]{1,4}$/.test(valore)
    ? { valore }
    : { valore, errore: 'Il codice del volo è fatto da 2 caratteri della compagnia e da 1 a 4 numeri (es. AZ610)' }
}

export function orario(s: string): Esito {
  const m = s.trim().match(/^(\d{1,2})[:.](\d{2})$/)
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return { valore: s.trim(), errore: "Scrivi l'ora così: 14:30" }
  return { valore: `${m[1].padStart(2, '0')}:${m[2]}` }
}

export function data(s: string, f: Finestra): Esito {
  const valore = s.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valore) || Number.isNaN(new Date(valore).getTime())) return { valore, errore: 'Scegli una data' }
  if (valore < f.da || valore > f.a) return { valore, avviso: `Sicuro? Il ${dataItaliana(valore)} è fuori dalle date del viaggio` }
  return { valore }
}

/** Data che deve venire dopo un'altra (es. check-out dopo il check-in). */
export function dopoDi(s: string, prima: string, cosa: string): Esito {
  return s > prima ? { valore: s } : { valore: s, errore: `${cosa} deve venire dopo il ${dataItaliana(prima)}` }
}

/** Aeroporti utili al viaggio (arrivi, partenze dall'Italia e scali più comuni) con il loro fuso. */
const AEROPORTI: Record<string, string> = {
  JFK: 'America/New_York', LGA: 'America/New_York', EWR: 'America/New_York',
  CUN: 'America/Cancun', CZM: 'America/Cancun', TQO: 'America/Cancun', CTM: 'America/Cancun',
  MID: 'America/Merida',
  FCO: 'Europe/Rome', CIA: 'Europe/Rome', MXP: 'Europe/Rome', LIN: 'Europe/Rome', BGY: 'Europe/Rome', NAP: 'Europe/Rome',
  VCE: 'Europe/Rome', BLQ: 'Europe/Rome', PSA: 'Europe/Rome', FLR: 'Europe/Rome', CTA: 'Europe/Rome', PMO: 'Europe/Rome',
  BRI: 'Europe/Rome', TRN: 'Europe/Rome',
  MAD: 'Europe/Madrid', BCN: 'Europe/Madrid', CDG: 'Europe/Paris', ORY: 'Europe/Paris', FRA: 'Europe/Berlin', MUC: 'Europe/Berlin',
  AMS: 'Europe/Amsterdam', LHR: 'Europe/London', LGW: 'Europe/London', ZRH: 'Europe/Zurich', LIS: 'Europe/Lisbon', IST: 'Europe/Istanbul',
  ATL: 'America/New_York', MIA: 'America/New_York', IAD: 'America/New_York', BOS: 'America/New_York', PHL: 'America/New_York',
  ORD: 'America/Chicago', DFW: 'America/Chicago', IAH: 'America/Chicago', MEX: 'America/Mexico_City',
}
export const fusoAeroporto = (codice: string): string | undefined => AEROPORTI[codice.trim().toUpperCase()]

export function aeroporto(s: string): Esito {
  const valore = s.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(valore)) return { valore, errore: "L'aeroporto si scrive con 3 lettere (es. JFK, CUN, FCO)" }
  return fusoAeroporto(valore) ? { valore } : { valore, avviso: `Non conosco ${valore}: controlla che sia giusto (il fuso orario non lo posso calcolare)` }
}
