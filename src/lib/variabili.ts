const RICHIESTE = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'] as const

/** Nella build di produzione le variabili di Supabase sono obbligatorie: senza, l'app sarebbe una pagina bianca. */
export function verificaVariabili(mode: string, env: Record<string, string | undefined>): void {
  if (mode !== 'production') return
  const mancanti = RICHIESTE.filter((k) => !env[k]?.trim())
  if (mancanti.length) {
    throw new Error(`Mancano le variabili ${mancanti.join(', ')}: impostale in GitHub → Settings → Variables (o in .env.local).`)
  }
}
