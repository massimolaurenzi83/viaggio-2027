// Audioguide offline: gli MP3 vanno nella cache 'audio', la stessa che il service worker usa (CacheFirst).
export const CACHE_AUDIO = 'audio'

async function apri(): Promise<Cache | null> {
  try { return typeof caches === 'undefined' || !caches ? null : await caches.open(CACHE_AUDIO) } catch { return null }
}

export async function contaPronti(urls: string[]): Promise<number> {
  const c = await apri()
  if (!c) return 0
  let n = 0
  for (const u of urls) if (await c.match(u)) n++
  return n
}

/** Scarica gli MP3 mancanti; `avanzamento` riceve quanti sono pronti finora (compresi quelli che c'erano già). */
export async function scaricaAudio(urls: string[], avanzamento: (pronti: number) => void): Promise<{ pronti: number; falliti: number }> {
  const c = await apri()
  if (!c) return { pronti: 0, falliti: urls.length }
  let pronti = 0, falliti = 0
  for (const u of urls) {
    if (await c.match(u)) { avanzamento(++pronti); continue }
    try {
      const r = await fetch(u)
      if (!r.ok) throw new Error(String(r.status))
      await c.put(u, r)
      avanzamento(++pronti)
    } catch { falliti++ }
  }
  return { pronti, falliti }
}
