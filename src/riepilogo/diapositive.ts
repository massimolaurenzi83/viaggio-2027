// Le diapositive del filmato "Il nostro viaggio": stessi dati per lo schermo e per il video.
import type { Paese } from '../contenuti/tipi'
import type { Statistiche } from './statistiche'

export type Diapositiva = {
  tipo: 'apertura' | 'numero' | 'vincitori' | 'foto' | 'canzone' | 'pagella' | 'chiusura'
  titolo: string; grande?: string; sotto?: string; righe?: string[]
  foto?: { percorso: string; sfida: boolean }; colore?: string
  /** Solo le foto: di quale paese sono (serve a cambiare musica). */
  paese?: Paese
  /** Millisecondi sullo schermo. */
  durata: number
}

const NOME_PAESE = { ny: 'New York', mx: 'Messico' }
const migliaia = (n: number) => n.toLocaleString('it-IT')

export function diapositive(s: Statistiche, nome: (id: string) => string): Diapositiva[] {
  const d: Diapositiva[] = [
    { tipo: 'apertura', titolo: 'Il nostro viaggio', sotto: 'New York + Messico · agosto 2027', durata: 4000 },
    { tipo: 'numero', titolo: 'Abbiamo percorso', grande: `${migliaia(s.kmVolo + s.kmTerra)} km`, sotto: `${migliaia(s.kmTerra)} a terra, il resto in volo`, durata: 5000 },
    { tipo: 'numero', titolo: `${s.tappe} tappe`, grande: `${s.timbri} timbri`, sotto: `${s.foto} foto nell'album`, durata: 5000 },
  ]
  const v = s.vincitori
  const righe = [
    v.totale && `🏆 Classifica: ${v.totale}`, v.quiz && `🧠 Quiz: ${v.quiz}`, v.bingo && `🎯 Bingo: ${v.bingo}`,
    v.parole && `🗣️ Parole: ${v.parole}`, v.timbri && `🛂 Timbri: ${v.timbri}`, v.sfide && `📸 Sfide: ${v.sfide}`,
  ].filter(Boolean) as string[]
  if (righe.length) d.push({ tipo: 'vincitori', titolo: 'I campioni', righe, durata: 6000 })
  for (const f of s.fotoTop.slice(0, 8)) {
    d.push({ tipo: 'foto', titolo: `${NOME_PAESE[f.paese]} · giorno ${f.giorno}`, sotto: `di ${nome(f.autore)} · ${f.cuori} ❤️`, foto: { percorso: f.percorso, sfida: f.sfida }, paese: f.paese, durata: 3500 })
  }
  if (s.canzone) d.push({ tipo: 'canzone', titolo: 'La canzone del viaggio', grande: s.canzone.titolo, sotto: s.canzone.artista, durata: 5000 })
  for (const p of s.pagelle) d.push({ tipo: 'pagella', titolo: p.nome, grande: p.titolo, sotto: `${p.motivo} · voto ${p.voto}`, colore: p.colore, durata: 4000 })
  d.push({ tipo: 'chiusura', titolo: 'Alla prossima avventura', sotto: 'Viaggio 2027', durata: 4000 })
  return d
}
