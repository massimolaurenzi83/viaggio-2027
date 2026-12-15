// Funzioni pure per la pronuncia delle parole del giorno (provate in parole.test.ts).
const VOCI = { en: 'en_US-lessac-medium', es: 'es_MX-claude-high', yua: 'es_MX-claude-high' }
const ACCENTI = { à: 'á', è: 'é', ì: 'í', ò: 'ó', ù: 'ú' }

/** Voce Piper per la lingua: il maya non ha voci sintetiche, si usa lo spagnolo messicano. */
export const voceParola = (lingua) => VOCI[lingua]

/** Cosa far dire alla voce: la parola stessa; per il maya la pronuncia scritta, ripulita per la voce spagnola. */
export const testoDaDire = (p) => p.lingua !== 'yua' ? p.parola
  : p.pronuncia.replace(/\(.*?\)/g, '').replace(/-/g, '').replace(/[àèìòù]/g, (c) => ACCENTI[c]).replace(/\s+/g, ' ').trim()
