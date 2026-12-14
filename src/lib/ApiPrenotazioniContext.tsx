import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { creaApiPrenotazioni, type ApiPrenotazioni, type Prenotazione } from './prenotazioni'
import { clientSupabase } from './supabase'
import { leggiCopia, salvaCopia } from './copiaLocale'

export type ApiPrenotazioniConAscolto = ApiPrenotazioni & { ascolta(quandoCambia: () => void): () => void }

let predefinita: ApiPrenotazioniConAscolto | null = null
function apiPredefinita(): ApiPrenotazioniConAscolto {
  predefinita ??= {
    ...creaApiPrenotazioni(clientSupabase() as unknown as Parameters<typeof creaApiPrenotazioni>[0]),
    ascolta(quandoCambia) {
      const c = clientSupabase()
      const canale = c
        .channel(`prenotazioni-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => quandoCambia())
        .subscribe()
      return () => { void c.removeChannel(canale) }
    },
  }
  return predefinita
}

const Contesto = createContext<ApiPrenotazioniConAscolto | null>(null)

export function ApiPrenotazioniProvider({ api, children }: { api: ApiPrenotazioniConAscolto; children: ReactNode }) {
  return <Contesto.Provider value={api}>{children}</Contesto.Provider>
}

export function useApiPrenotazioni(): ApiPrenotazioniConAscolto {
  return useContext(Contesto) ?? apiPredefinita()
}

/** Tutte le prenotazioni, in ordine di data, aggiornate in tempo reale. */
export function usePrenotazioni() {
  const api = useApiPrenotazioni()
  // L'ultima copia resta sul telefono: in viaggio, senza rete, codici e orari si vedono lo stesso.
  const [lista, setLista] = useState<Prenotazione[]>(() => leggiCopia<Prenotazione[]>('prenotazioni') ?? [])
  const [pronto, setPronto] = useState(() => leggiCopia('prenotazioni') !== null)
  const [errore, setErrore] = useState(false)
  const vivo = useRef(true)
  const ricarica = useCallback(async () => {
    try {
      const l = await api.lista()
      if (vivo.current) { setLista(l); setPronto(true); setErrore(false); salvaCopia('prenotazioni', l) }
    } catch {
      if (vivo.current) setErrore(true)
    }
  }, [api])
  useEffect(() => {
    vivo.current = true
    void ricarica()
    const smetti = api.ascolta(() => void ricarica())
    return () => { vivo.current = false; smetti() }
  }, [api, ricarica])
  return { lista, pronto, errore, ricarica }
}
