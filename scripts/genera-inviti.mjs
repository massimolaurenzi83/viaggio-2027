// Genera (o rigenera) i link personali dei partecipanti e stampa il messaggio da mandare su WhatsApp.
// Si esegue SUL PC, perché la chiave di servizio resta qui in .env.local:
//   node scripts/genera-inviti.mjs            -> tutti e 5
//   node scripts/genera-inviti.mjs Aurora     -> solo Aurora
// Rigenerare un link scollega i telefoni che usavano quello vecchio.
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { generaCodice, formattaCodice, linkInvito } from './lib/codici.mjs'

const fileEnv = new URL('../.env.local', import.meta.url)
if (existsSync(fileEnv)) process.loadEnvFile(fileEnv)
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY: CHIAVE, APP_URL } = process.env
if (!SUPABASE_URL || !CHIAVE || !APP_URL) {
  console.error('Mancano SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o APP_URL in .env.local')
  process.exit(1)
}

async function api(percorso, opzioni = {}) {
  const risposta = await fetch(`${SUPABASE_URL}${percorso}`, {
    ...opzioni,
    headers: {
      apikey: CHIAVE,
      Authorization: `Bearer ${CHIAVE}`,
      'Content-Type': 'application/json',
      ...opzioni.headers,
    },
  })
  if (!risposta.ok) {
    console.error(`Errore ${risposta.status} su ${percorso}: ${await risposta.text()}`)
    process.exit(1)
  }
  const testo = await risposta.text()
  return testo ? JSON.parse(testo) : null
}

const richiesto = process.argv[2]
const tutti = await api('/rest/v1/participants?select=id,nome&order=created_at')
const scelti = richiesto ? tutti.filter((p) => p.nome.toLowerCase() === richiesto.toLowerCase()) : tutti
if (scelti.length === 0) {
  console.error(`Nessun partecipante si chiama "${richiesto}". Nomi: ${tutti.map((p) => p.nome).join(', ')}`)
  process.exit(1)
}

for (const p of scelti) {
  const codice = generaCodice()
  const hash = createHash('sha256').update(codice).digest('hex')
  await api(`/rest/v1/participants?id=eq.${p.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ invite_hash: hash }),
    headers: { Prefer: 'return=minimal' },
  })
  await api('/rest/v1/rpc/revoca_dispositivi', {
    method: 'POST',
    body: JSON.stringify({ p_participant: p.id }),
  })
  console.log(`${p.nome}: ${linkInvito(APP_URL, codice)} — codice ${formattaCodice(codice)}`)
}
