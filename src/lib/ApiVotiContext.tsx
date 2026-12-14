import { createContext, useContext, type ReactNode } from 'react'
import { creaApiVoti, type ApiVoti } from './voti'
import { clientSupabase } from './supabase'

/** API del voto più l'ascolto in tempo reale dei cambi di voto (Supabase Realtime). */
export type ApiConAscolto = ApiVoti & { ascolta(quandoCambia: () => void): () => void }

let predefinita: ApiConAscolto | null = null
function apiPredefinita(): ApiConAscolto {
  predefinita ??= {
    ...creaApiVoti(clientSupabase()),
    ascolta(quandoCambia) {
      const c = clientSupabase()
      const canale = c
        .channel(`voti-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'votes' }, () => quandoCambia())
        .subscribe()
      return () => { void c.removeChannel(canale) }
    },
  }
  return predefinita
}

const Contesto = createContext<ApiConAscolto | null>(null)

/** Nei test si passa un'API finta; nell'app si usa quella vera su Supabase. */
export function ApiVotiProvider({ api, children }: { api: ApiConAscolto; children: ReactNode }) {
  return <Contesto.Provider value={api}>{children}</Contesto.Provider>
}

export function useApiVoti(): ApiConAscolto {
  return useContext(Contesto) ?? apiPredefinita()
}
