import { useCallback, useEffect, useRef, useState } from 'react'
import { useApiItinerario } from './ApiItinerarioContext'
import type { Attivita, Impostazioni, Voce } from './itinerario'
import { leggiCopia, salvaCopia } from './copiaLocale'

export type DatiItinerario = {
  pronto: boolean
  errore: boolean
  impostazioni: Impostazioni | null
  voci: Voce[]
  attivita: Attivita[]
  /** L'ultima attività arrivata in tempo reale (per il toast). */
  novita: Attivita | null
  ricarica(): Promise<void>
}

const RISERVA_MS = 30_000

type Copia = { impostazioni: Impostazioni | null; voci: Voce[]; attivita: Attivita[] }
const ATTESA_EVENTI_MS = 300

/**
 * Itinerario condiviso: tappe, impostazioni e registro, aggiornati in tempo reale con un controllo periodico di riserva.
 * L'ultima copia resta sul telefono: senza rete si vede quella (con errore = true per l'avviso).
 */
export function useItinerario(): DatiItinerario {
  const api = useApiItinerario()
  const [copia] = useState(() => leggiCopia<Copia>('itinerario'))
  const [impostazioni, setImpostazioni] = useState<Impostazioni | null>(copia?.impostazioni ?? null)
  const [voci, setVoci] = useState<Voce[]>(copia?.voci ?? [])
  const [attivita, setAttivita] = useState<Attivita[]>(copia?.attivita ?? [])
  const [novita, setNovita] = useState<Attivita | null>(null)
  const [pronto, setPronto] = useState(!!copia)
  const [errore, setErrore] = useState(false)
  const vivo = useRef(true)
  const ultima = useRef(0)

  const ricarica = useCallback(async () => {
    const mia = ++ultima.current
    try {
      const [i, v, a] = await Promise.all([api.impostazioni(), api.voci(), api.attivita()])
      // Una risposta partita prima di un'altra non deve rimettere dati vecchi.
      if (!vivo.current || mia !== ultima.current) return
      setImpostazioni(i); setVoci(v); setAttivita(a); setErrore(false); setPronto(true)
      salvaCopia('itinerario', { impostazioni: i, voci: v, attivita: a } satisfies Copia)
    } catch {
      if (vivo.current && mia === ultima.current) setErrore(true)
    }
  }, [api])

  useEffect(() => {
    vivo.current = true
    void ricarica()
    // Un "Genera" produce decine di eventi: si ricarica una volta sola, poco dopo l'ultimo.
    let attesa: ReturnType<typeof setTimeout> | undefined
    const smetti = api.ascolta((nuova) => {
      if (nuova) setNovita(nuova)
      clearTimeout(attesa)
      attesa = setTimeout(() => void ricarica(), ATTESA_EVENTI_MS)
    })
    const t = setInterval(() => void ricarica(), RISERVA_MS)
    return () => { vivo.current = false; smetti(); clearInterval(t); clearTimeout(attesa) }
  }, [api, ricarica])

  return { pronto, errore, impostazioni, voci, attivita, novita, ricarica }
}
