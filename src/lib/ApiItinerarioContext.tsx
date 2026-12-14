import { createContext, useContext, type ReactNode } from 'react'
import { creaApiItinerario, type ApiItinerario, type Attivita } from './itinerario'
import { clientSupabase } from './supabase'

/** API dell'itinerario più l'ascolto in tempo reale: tappe, impostazioni e registro (con la nuova attività, se c'è). */
export type ApiItinerarioConAscolto = ApiItinerario & { ascolta(quandoCambia: (nuova?: Attivita) => void): () => void }

let predefinita: ApiItinerarioConAscolto | null = null
function apiPredefinita(): ApiItinerarioConAscolto {
  predefinita ??= {
    ...creaApiItinerario(clientSupabase() as unknown as Parameters<typeof creaApiItinerario>[0]),
    ascolta(quandoCambia) {
      const c = clientSupabase()
      const canale = c
        .channel(`itinerario-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'itinerary_items' }, () => quandoCambia())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'itinerary_settings' }, () => quandoCambia())
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity' }, (p) => quandoCambia(p.new as Attivita))
        .subscribe()
      return () => { void c.removeChannel(canale) }
    },
  }
  return predefinita
}

const Contesto = createContext<ApiItinerarioConAscolto | null>(null)

export function ApiItinerarioProvider({ api, children }: { api: ApiItinerarioConAscolto; children: ReactNode }) {
  return <Contesto.Provider value={api}>{children}</Contesto.Provider>
}

export function useApiItinerario(): ApiItinerarioConAscolto {
  return useContext(Contesto) ?? apiPredefinita()
}
