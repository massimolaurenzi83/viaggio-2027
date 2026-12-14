import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { creaApiGiochi, STATO_VUOTO, type ApiGiochi, type ClientGiochi, type StatoGiochi } from './giochi'
import { clientSupabase } from './supabase'

export type ApiGiochiConAscolto = ApiGiochi & { ascolta(quandoCambia: () => void): () => void }

const TABELLE = ['checkins', 'quiz_answers', 'challenge_entries', 'challenge_votes', 'word_uses', 'bingo_marks', 'songs_proposed', 'playlists']

let predefinita: ApiGiochiConAscolto | null = null
function apiPredefinita(): ApiGiochiConAscolto {
  predefinita ??= {
    ...creaApiGiochi(clientSupabase() as unknown as ClientGiochi),
    ascolta(quandoCambia) {
      const c = clientSupabase()
      let canale = c.channel(`giochi-${Math.random().toString(36).slice(2)}`)
      for (const table of TABELLE) canale = canale.on('postgres_changes', { event: '*', schema: 'public', table }, () => quandoCambia())
      canale.subscribe()
      return () => { void c.removeChannel(canale) }
    },
  }
  return predefinita
}

const Contesto = createContext<ApiGiochiConAscolto | null>(null)

export function ApiGiochiProvider({ api, children }: { api: ApiGiochiConAscolto; children: ReactNode }) {
  return <Contesto.Provider value={api}>{children}</Contesto.Provider>
}

export function useApiGiochi(): ApiGiochiConAscolto {
  return useContext(Contesto) ?? apiPredefinita()
}

/** Tutto lo stato dei giochi (timbri, quiz, sfide, parole, bingo, brani, punteggi), aggiornato in tempo reale. */
export function useGiochi() {
  const api = useApiGiochi()
  const [stato, setStato] = useState<StatoGiochi>(STATO_VUOTO)
  const [pronto, setPronto] = useState(false)
  const [errore, setErrore] = useState(false)
  const vivo = useRef(true)
  const ricarica = useCallback(async () => {
    try {
      const s = await api.stato()
      if (vivo.current) { setStato(s); setPronto(true); setErrore(false) }
    } catch {
      if (vivo.current) setErrore(true)
    }
  }, [api])
  useEffect(() => {
    vivo.current = true
    void ricarica()
    let attesa: ReturnType<typeof setTimeout> | undefined
    // Più tabelle cambiano insieme (es. un cuore): una sola ricarica.
    const smetti = api.ascolta(() => { clearTimeout(attesa); attesa = setTimeout(() => void ricarica(), 250) })
    return () => { vivo.current = false; clearTimeout(attesa); smetti() }
  }, [api, ricarica])
  return { stato, pronto, errore, ricarica }
}
