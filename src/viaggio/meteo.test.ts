import { describe, expect, it, vi } from 'vitest'
import { caricaMeteo, descriviMeteo, meteoAllOra, urlMeteo } from './meteo'

const RISPOSTA = {
  hourly: {
    time: ['2027-08-16T09:00', '2027-08-16T10:00'],
    temperature_2m: [27.4, 29.1],
    precipitation_probability: [10, 60],
    weather_code: [1, 61],
  },
}

describe('meteo', () => {
  it('URL di Open-Meteo con coordinate e fuso del luogo', () => {
    expect(urlMeteo(40.7484, -73.9857, 'America/New_York')).toBe(
      'https://api.open-meteo.com/v1/forecast?latitude=40.7484&longitude=-73.9857&hourly=temperature_2m,precipitation_probability,weather_code&timezone=America%2FNew_York&forecast_days=16')
  })
  it('sceglie l\'ora locale della visita (l\'ora in corso)', () => {
    expect(meteoAllOra(RISPOSTA, '2027-08-16', '09:30')).toEqual({ temperatura: 27, pioggia: 10, codice: 1 })
    expect(meteoAllOra(RISPOSTA, '2027-08-16', '10:10')).toEqual({ temperatura: 29, pioggia: 60, codice: 61 })
    expect(meteoAllOra(RISPOSTA, '2027-09-01', '10:00')).toBeNull()
  })
  it('descrive i codici WMO in italiano', () => {
    expect(descriviMeteo(0).testo).toBe('Sereno')
    expect(descriviMeteo(61).testo).toBe('Pioggia')
    expect(descriviMeteo(95).testo).toBe('Temporale')
  })

  it('con segnale debole non resta appeso: dopo 8 secondi usa la copia salvata', async () => {
    vi.useFakeTimers()
    localStorage.setItem('viaggio-2027:meteo:1,2', JSON.stringify(RISPOSTA))
    const appesa = ((_u: string, o?: RequestInit) => new Promise<Response>((_r, rifiuta) => {
      o?.signal?.addEventListener('abort', () => rifiuta(new DOMException('scaduto', 'TimeoutError')))
    })) as typeof fetch
    const p = caricaMeteo(1, 2, 'America/New_York', appesa)
    await vi.advanceTimersByTimeAsync(8000)
    expect(await p).toEqual(RISPOSTA)
    vi.useRealTimers()
    localStorage.clear()
  })
})
