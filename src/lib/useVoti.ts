import { useCallback, useEffect, useRef, useState } from 'react'
import type { Paese } from '../contenuti/tipi'
import { useApiVoti } from './ApiVotiContext'
import type { Avanzamento, StatoVoto, Valore } from './voti'

export type DatiVoto = {
  pronto: boolean
  errore: boolean
  voti: Map<string, Valore>
  jolly: Partial<Record<Paese, string>>
  stato: StatoVoto | null
  avanzamento: Avanzamento[]
  /** Luoghi tolti dal voto dall'admin: fuori dal mazzo e dai contatori. */
  disattivati: Set<string>
  /** Registra il voto: compare subito, e torna com'era se il server lo rifiuta (l'errore viene rilanciato). */
  vota(slug: string, valore: Valore): Promise<void>
  ricarica(): Promise<void>
}

const RISERVA_MS = 20_000

/** Voti propri, stato della votazione e avanzamento di tutti, aggiornati in tempo reale (con controllo periodico di riserva). */
export function useVoti(): DatiVoto {
  const api = useApiVoti()
  const [voti, setVoti] = useState<Map<string, Valore>>(new Map())
  const [jolly, setJolly] = useState<Partial<Record<Paese, string>>>({})
  const [stato, setStato] = useState<StatoVoto | null>(null)
  const [avanzamento, setAvanzamento] = useState<Avanzamento[]>([])
  const [disattivati, setDisattivati] = useState<Set<string>>(new Set())
  const [pronto, setPronto] = useState(false)
  const [errore, setErrore] = useState(false)
  const vivo = useRef(true)

  const ricarica = useCallback(async () => {
    try {
      const [v, s, a, j, d] = await Promise.all([api.mieiVoti(), api.stato(), api.avanzamento(), api.mieiJolly(), api.disattivati()])
      if (!vivo.current) return
      setVoti(v); setStato(s); setAvanzamento(a); setJolly(j); setDisattivati((p) => (p.size === d.size && [...d].every((x) => p.has(x)) ? p : d)); setErrore(false); setPronto(true)
    } catch {
      if (vivo.current) setErrore(true)
    }
  }, [api])

  useEffect(() => {
    vivo.current = true
    void ricarica()
    const smetti = api.ascolta(() => void ricarica())
    const t = setInterval(() => void ricarica(), RISERVA_MS)
    return () => { vivo.current = false; smetti(); clearInterval(t) }
  }, [api, ricarica])

  const vota = useCallback(async (slug: string, valore: Valore) => {
    let prima: Valore | undefined
    setVoti((m) => { prima = m.get(slug); return new Map(m).set(slug, valore) })
    try {
      await api.vota(slug, valore)
      void api.avanzamento().then((a) => vivo.current && setAvanzamento(a), () => {})
    } catch (e) {
      setVoti((m) => {
        const n = new Map(m)
        if (prima === undefined) n.delete(slug)
        else n.set(slug, prima)
        return n
      })
      throw e
    }
  }, [api])

  return { pronto, errore, voti, jolly, stato, avanzamento, disattivati, vota, ricarica }
}
