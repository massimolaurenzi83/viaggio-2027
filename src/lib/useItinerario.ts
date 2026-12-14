import { useCallback, useEffect, useRef, useState } from 'react'
import { useApiItinerario } from './ApiItinerarioContext'
import type { Attivita, Impostazioni, Voce } from './itinerario'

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

/** Itinerario condiviso: tappe, impostazioni e registro, aggiornati in tempo reale con un controllo periodico di riserva. */
export function useItinerario(): DatiItinerario {
  const api = useApiItinerario()
  const [impostazioni, setImpostazioni] = useState<Impostazioni | null>(null)
  const [voci, setVoci] = useState<Voce[]>([])
  const [attivita, setAttivita] = useState<Attivita[]>([])
  const [novita, setNovita] = useState<Attivita | null>(null)
  const [pronto, setPronto] = useState(false)
  const [errore, setErrore] = useState(false)
  const vivo = useRef(true)

  const ricarica = useCallback(async () => {
    try {
      const [i, v, a] = await Promise.all([api.impostazioni(), api.voci(), api.attivita()])
      if (!vivo.current) return
      setImpostazioni(i); setVoci(v); setAttivita(a); setErrore(false); setPronto(true)
    } catch {
      if (vivo.current) setErrore(true)
    }
  }, [api])

  useEffect(() => {
    vivo.current = true
    void ricarica()
    const smetti = api.ascolta((nuova) => { if (nuova) setNovita(nuova); void ricarica() })
    const t = setInterval(() => void ricarica(), RISERVA_MS)
    return () => { vivo.current = false; smetti(); clearInterval(t) }
  }, [api, ricarica])

  return { pronto, errore, impostazioni, voci, attivita, novita, ricarica }
}
