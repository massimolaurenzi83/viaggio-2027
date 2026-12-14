import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { creaApiAlbum, type ApiAlbum, type ClientAlbum, type Foto } from './album'
import { clientSupabase } from './supabase'

export type ApiAlbumConAscolto = ApiAlbum & { ascolta(quandoCambia: () => void): () => void }

let predefinita: ApiAlbumConAscolto | null = null
function apiPredefinita(): ApiAlbumConAscolto {
  let reale: ApiAlbum | null = null
  const r = () => (reale ??= creaApiAlbum(clientSupabase() as unknown as ClientAlbum))
  predefinita ??= {
    lista: () => r().lista(), carica: (b, i) => r().carica(b, i), links: (p) => r().links(p), cuore: (id) => r().cuore(id),
    togli: (f) => r().togli(f), segnaOriginale: (id) => r().segnaOriginale(id), spazio: () => r().spazio(),
    ascolta(quandoCambia) {
      const c = clientSupabase()
      const canale = c.channel(`album-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'photos' }, () => quandoCambia())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'photo_hearts' }, () => quandoCambia())
        .subscribe()
      return () => { void c.removeChannel(canale) }
    },
  }
  return predefinita
}

const Contesto = createContext<ApiAlbumConAscolto | null>(null)
export function ApiAlbumProvider({ api, children }: { api: ApiAlbumConAscolto; children: ReactNode }) {
  return <Contesto.Provider value={api}>{children}</Contesto.Provider>
}
export function useApiAlbum(): ApiAlbumConAscolto {
  return useContext(Contesto) ?? apiPredefinita()
}

/** Le foto dell'album, aggiornate in tempo reale. */
export function useAlbum() {
  const api = useApiAlbum()
  const [foto, setFoto] = useState<Foto[]>([])
  const [pronto, setPronto] = useState(false)
  const [errore, setErrore] = useState(false)
  const vivo = useRef(true)
  const ricarica = useCallback(async () => {
    try {
      const l = await api.lista()
      if (vivo.current) { setFoto(l); setPronto(true); setErrore(false) }
    } catch {
      if (vivo.current) setErrore(true)
    }
  }, [api])
  useEffect(() => {
    vivo.current = true
    void ricarica()
    let attesa: ReturnType<typeof setTimeout> | undefined
    const smetti = api.ascolta(() => { clearTimeout(attesa); attesa = setTimeout(() => void ricarica(), 250) })
    return () => { vivo.current = false; clearTimeout(attesa); smetti() }
  }, [api, ricarica])
  return { foto, pronto, errore, ricarica }
}
