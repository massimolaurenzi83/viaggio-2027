import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { accediConCodice, caricaPartecipante, type ClientSessione, type Partecipante } from './sessione'
import { clientSupabase } from './supabase'

export type StatoSessione = 'caricamento' | 'ospite' | 'pronto' | 'errore'
export type Sessione = {
  stato: StatoSessione
  partecipante: Partecipante | null
  /** Rilancia ErroreCodice / ErroreTroppiTentativi / ErroreServer: le pagine mostrano il messaggio. */
  accedi(input: string): Promise<void>
  riprova(): void
}

const Contesto = createContext<Sessione | null>(null)

export function SessioneProvider({ children, client }: { children: ReactNode; client?: ClientSessione }) {
  const [stato, setStato] = useState<StatoSessione>('caricamento')
  const [partecipante, setPartecipante] = useState<Partecipante | null>(null)
  const [giro, setGiro] = useState(0)
  const c = client ?? (clientSupabase() as unknown as ClientSessione)

  useEffect(() => {
    let attivo = true
    setStato('caricamento')
    caricaPartecipante(c).then(
      (p) => { if (attivo) { setPartecipante(p); setStato(p ? 'pronto' : 'ospite') } },
      () => { if (attivo) setStato('errore') },
    )
    return () => { attivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [giro])

  const accedi = useCallback(async (input: string) => {
    const p = await accediConCodice(c, input)
    setPartecipante(p)
    setStato('pronto')
  }, [c])

  const riprova = useCallback(() => setGiro((g) => g + 1), [])

  return <Contesto.Provider value={{ stato, partecipante, accedi, riprova }}>{children}</Contesto.Provider>
}

export function useSessione(): Sessione {
  const s = useContext(Contesto)
  if (!s) throw new Error('useSessione va usato dentro SessioneProvider')
  return s
}
