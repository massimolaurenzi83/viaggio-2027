// Il trailer parte a ogni apertura dell'app (non al ritorno dallo sfondo), finché non si spunta "Non mostrarlo più".
// sessionStorage vive quanto l'apertura: chiudendo l'app si azzera.
const CHIAVE = 'viaggio-2027:trailer-aperto'

export function trailerGiaVisto(): boolean {
  try { return sessionStorage.getItem(CHIAVE) === '1' } catch { return false }
}

export function segnaTrailerVisto(): void {
  try { sessionStorage.setItem(CHIAVE, '1') } catch { /* niente */ }
}
