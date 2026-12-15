import { ErroreCodice, ErroreTroppiTentativi } from './sessione'

export type Problema = 'codice' | 'tentativi' | 'server'

export function tipoProblema(e: unknown): Problema {
  if (e instanceof ErroreCodice) return 'codice'
  if (e instanceof ErroreTroppiTentativi) return 'tentativi'
  return 'server'
}

export const MESSAGGI: Record<Exclude<Problema, 'server'>, string> = {
  codice: 'Questo link non è valido o è stato sostituito. Chiedi a Ciccio un link nuovo.',
  tentativi: "Troppi tentativi: riprova tra un'ora.",
}

/** Per il codice scritto a mano: di solito è un errore di battitura, non un link sostituito. */
export const CODICE_DIGITATO = 'Codice non riconosciuto: controlla di averlo scritto bene. Se è giusto, chiedi a Ciccio un link nuovo.'
