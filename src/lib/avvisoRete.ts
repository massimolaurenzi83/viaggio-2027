/** Segnala che un salvataggio non è arrivato al server (di solito: niente rete). Lo mostra AvvisoRete. */
export const EVENTO_RETE = 'viaggio-2027:senza-rete'
export function avvisaRete() { window.dispatchEvent(new Event(EVENTO_RETE)) }
