import type { Etichetta, Fuso, Luogo } from '../contenuti/tipi'

/** Minuti di differenza tra l'ora del fuso e UTC in quell'istante. */
function scostamento(fuso: string, adesso: Date): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(adesso).map((x) => [x.type, x.value]),
  )
  const locale = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute)
  return Math.round((locale - Math.floor(adesso.getTime() / 60000) * 60000) / 60000)
}

/** Ora "HH:MM" nel fuso del luogo e differenza rispetto all'Italia. */
export function oraLocale(fuso: Fuso, adesso: Date): { ora: string; differenza: string } {
  const ora = new Intl.DateTimeFormat('it-IT', { timeZone: fuso, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(adesso)
  const ore = (scostamento('Europe/Rome', adesso) - scostamento(fuso, adesso)) / 60
  const differenza = ore === 0
    ? "stessa ora dell'Italia"
    : `${Math.abs(ore)} h ${ore > 0 ? 'indietro' : 'avanti'} rispetto all'Italia`
  return { ora, differenza }
}

/** Indirizzo di una foto del catalogo (versione piccola per carte e anteprime). */
export function urlFoto(file: string, piccola = false): string {
  return import.meta.env.BASE_URL + (piccola ? file.replace(/\.webp$/, '-piccola.webp') : file)
}

export function linkMappa(l: Pick<Luogo, 'mappa'>): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.mappa)}`
}

export const ETICHETTE: Record<Etichetta, { testo: string; tono: 'turchese' | 'arancio' | 'fucsia' }> = {
  'in-stagione': { testo: 'In stagione ad agosto', tono: 'turchese' },
  sargassum: { testo: 'Possibile sargassum', tono: 'arancio' },
  lontano: { testo: 'Serve una notte in più', tono: 'fucsia' },
  'orari-da-verificare': { testo: 'Date e orari da verificare', tono: 'arancio' },
}
