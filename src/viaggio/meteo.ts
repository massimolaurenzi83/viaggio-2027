// Meteo all'ora della visita da Open-Meteo (gratuito, senza chiave), come in Samhain.
export type Meteo = { temperatura: number; pioggia: number; codice: number }
type Risposta = { hourly?: { time: string[]; temperature_2m: number[]; precipitation_probability: number[]; weather_code: number[] } }

export const urlMeteo = (lat: number, lng: number, fuso: string) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=temperature_2m,precipitation_probability,weather_code&timezone=${encodeURIComponent(fuso)}&forecast_days=16`

/** Dati dell'ora locale in corso (HH:MM → HH:00). Null se la data è oltre le previsioni. */
export function meteoAllOra(r: Risposta, data: string, ora: string): Meteo | null {
  const h = r.hourly
  if (!h) return null
  const hh = Number(ora.split(':')[0])
  const chiave = `${data}T${String(hh).padStart(2, '0')}:00`
  const i = h.time.indexOf(chiave)
  if (i < 0) return null
  return { temperatura: Math.round(h.temperature_2m[i]), pioggia: h.precipitation_probability[i] ?? 0, codice: h.weather_code[i] }
}

export function descriviMeteo(codice: number): { testo: string; emoji: string } {
  if (codice === 0) return { testo: 'Sereno', emoji: '☀️' }
  if (codice <= 2) return { testo: 'Poco nuvoloso', emoji: '🌤️' }
  if (codice === 3) return { testo: 'Nuvoloso', emoji: '☁️' }
  if (codice <= 48) return { testo: 'Nebbia', emoji: '🌫️' }
  if (codice <= 57) return { testo: 'Pioviggine', emoji: '🌦️' }
  if (codice <= 67 || (codice >= 80 && codice <= 82)) return { testo: 'Pioggia', emoji: '🌧️' }
  if (codice <= 77 || codice === 85 || codice === 86) return { testo: 'Neve', emoji: '❄️' }
  return { testo: 'Temporale', emoji: '⛈️' }
}

/** Scarica le previsioni (al massimo 8 s); senza rete restituisce l'ultima copia salvata per quel luogo. */
export async function caricaMeteo(lat: number, lng: number, fuso: string, invia: typeof fetch = fetch): Promise<Risposta | null> {
  const chiave = `viaggio-2027:meteo:${lat},${lng}`
  try {
    // In roaming con poco segnale la richiesta può restare appesa: dopo 8 s si usa la copia salvata.
    const ac = new AbortController()
    const t = setTimeout(() => ac.abort(), 8000)
    const r = await invia(urlMeteo(lat, lng, fuso), { signal: ac.signal }).finally(() => clearTimeout(t))
    if (!r.ok) throw new Error(String(r.status))
    const j = (await r.json()) as Risposta
    try { localStorage.setItem(chiave, JSON.stringify(j)) } catch { /* niente */ }
    return j
  } catch {
    try { const s = localStorage.getItem(chiave); return s ? (JSON.parse(s) as Risposta) : null } catch { return null }
  }
}
