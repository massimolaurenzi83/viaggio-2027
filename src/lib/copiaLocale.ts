// Ultima copia dei dati sul telefono, per aprire l'app e consultare itinerario e prenotazioni anche senza rete.
const PREFISSO = 'viaggio-2027:'

export function salvaCopia(chiave: string, dati: unknown): void {
  try { localStorage.setItem(PREFISSO + chiave, JSON.stringify(dati)) } catch { /* memoria piena o modalità privata */ }
}
export function leggiCopia<T>(chiave: string): T | null {
  try { const s = localStorage.getItem(PREFISSO + chiave); return s ? (JSON.parse(s) as T) : null } catch { return null }
}
export function togliCopia(chiave: string): void {
  try { localStorage.removeItem(PREFISSO + chiave) } catch { /* niente */ }
}
