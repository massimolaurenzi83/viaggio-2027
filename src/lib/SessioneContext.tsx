import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { accediConCodice, caricaPartecipante, type ClientSessione, type Partecipante } from './sessione'
import { clientSupabase } from './supabase'
import { leggiCopia, salvaCopia, togliCopia } from './copiaLocale'

export type StatoSessione = 'caricamento' | 'ospite' | 'pronto' | 'errore'
export type Sessione = {
  stato: StatoSessione
  partecipante: Partecipante | null
  /** Senza rete all'avvio: si usa l'ultima copia salvata sul telefono. */
  offline: boolean
  /** Rilancia ErroreCodice / ErroreTroppiTentativi / ErroreServer: le pagine mostrano il messaggio. */
  accedi(input: string): Promise<void>
  riprova(): void
  /** Aggiorna i dati locali del partecipante (es. dopo aver salvato il profilo). */
  aggiorna(modifiche: Partial<Partecipante>): void
}

const Contesto = createContext<Sessione | null>(null)

export function SessioneProvider({ children, client }: { children: ReactNode; client?: ClientSessione }) {
  const [stato, setStato] = useState<StatoSessione>('caricamento')
  const [partecipante, setPartecipante] = useState<Partecipante | null>(null)
  const [giro, setGiro] = useState(0)
  const [offline, setOffline] = useState(false)
  // Ogni caricamento o accesso apre una "generazione": i risultati di quelle vecchie vengono ignorati.
  const generazione = useRef(0)
  const c = client ?? (clientSupabase() as unknown as ClientSessione)

  useEffect(() => {
    const mia = ++generazione.current
    setStato('caricamento')
    caricaPartecipante(c).then(
      (p) => {
        if (generazione.current !== mia) return
        if (p) salvaCopia('partecipante', p); else togliCopia('partecipante')
        setPartecipante(p); setOffline(false); setStato(p ? 'pronto' : 'ospite')
      },
      () => {
        if (generazione.current !== mia) return
        const copia = leggiCopia<Partecipante>('partecipante')
        if (copia) { setPartecipante(copia); setOffline(true); setStato('pronto') } else setStato('errore')
      },
    )
    return () => { if (generazione.current === mia) generazione.current++ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [giro])

  // Tornata la rete dopo un avvio offline: si ricontrolla la sessione.
  useEffect(() => {
    if (!offline) return
    const torna = () => setGiro((g) => g + 1)
    window.addEventListener('online', torna)
    return () => window.removeEventListener('online', torna)
  }, [offline])

  const accedi = useCallback(async (input: string) => {
    ++generazione.current // i caricamenti ancora in corso non sovrascriveranno questo accesso
    const p = await accediConCodice(c, input)
    salvaCopia('partecipante', p)
    setPartecipante(p); setOffline(false)
    setStato('pronto')
  }, [c])

  const riprova = useCallback(() => setGiro((g) => g + 1), [])
  const aggiorna = useCallback((m: Partial<Partecipante>) => setPartecipante((p) => {
    const n = p ? { ...p, ...m } : p
    if (n) salvaCopia('partecipante', n)
    return n
  }), [])

  return <Contesto.Provider value={{ stato, partecipante, offline, accedi, riprova, aggiorna }}>{children}</Contesto.Provider>
}

/** Il partecipante se c'è una sessione, altrimenti null (per componenti usati anche fuori dal provider, es. nei test). */
export function usePartecipanteOpzionale(): Partecipante | null {
  return useContext(Contesto)?.partecipante ?? null
}

export function useSessione(): Sessione {
  const s = useContext(Contesto)
  if (!s) throw new Error('useSessione va usato dentro SessioneProvider')
  return s
}
