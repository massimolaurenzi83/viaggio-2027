import { describe, expect, it, vi } from 'vitest'
import { creaApiItinerario, dataDelGiorno, etichettaData, linkPortamiLi, ErroreNonAnnullabile, votiCambiati } from './itinerario'
import { ErroreServer } from './sessione'

const IMPOSTAZIONI = { dataInizio: '2027-08-15', ritmo: 'medio' as const, ordine: 'ny-mx' as const, generato: {} }

describe('date del viaggio', () => {
  it('NY parte il giorno di inizio, il Messico 4 giorni dopo (o il contrario)', () => {
    expect(etichettaData(dataDelGiorno(IMPOSTAZIONI, 'ny', 1))).toBe('dom 15 agosto')
    expect(etichettaData(dataDelGiorno(IMPOSTAZIONI, 'ny', 4))).toBe('mer 18 agosto')
    expect(etichettaData(dataDelGiorno(IMPOSTAZIONI, 'mx', 1))).toBe('gio 19 agosto')
    expect(etichettaData(dataDelGiorno({ ...IMPOSTAZIONI, ordine: 'mx-ny' }, 'ny', 1))).toBe('mer 25 agosto')
  })
})

describe('linkPortamiLi', () => {
  it('Apple Maps su iPhone, Google Maps altrove', () => {
    const l = { mappa: 'MoMA, New York', posizione: { lat: 40.76, lng: -73.97 } }
    expect(linkPortamiLi(l, 'ios')).toBe('https://maps.apple.com/?q=MoMA%2C%20New%20York&ll=40.76,-73.97')
    expect(linkPortamiLi(l, 'android')).toBe('https://www.google.com/maps/search/?api=1&query=MoMA%2C%20New%20York')
  })
})

describe('votiCambiati', () => {
  it('confronta i punteggi del momento della generazione con quelli attuali', () => {
    expect(votiCambiati({ moma: 12, pizza: 5 }, [{ slug: 'moma', punteggio: 12 }, { slug: 'pizza', punteggio: 5 }])).toBe(false)
    expect(votiCambiati({ moma: 12 }, [{ slug: 'moma', punteggio: 14 }])).toBe(true)
    expect(votiCambiati({ moma: 12 }, [{ slug: 'moma', punteggio: 12 }, { slug: 'pizza', punteggio: 3 }])).toBe(true)
    expect(votiCambiati(undefined, [{ slug: 'moma', punteggio: 12 }])).toBe(false)
  })
})

describe('creaApiItinerario', () => {
  it('"non più annullabile" diventa ErroreNonAnnullabile, la rete ErroreServer', async () => {
    const client = { rpc: vi.fn(async () => ({ data: null, error: { message: 'non più annullabile' } })), from: vi.fn() }
    await expect(creaApiItinerario(client).annulla(3)).rejects.toBeInstanceOf(ErroreNonAnnullabile)
    const rotto = { rpc: vi.fn(async () => { throw new TypeError('Failed to fetch') }), from: vi.fn() }
    await expect(creaApiItinerario(rotto).annulla(3)).rejects.toBeInstanceOf(ErroreServer)
  })

  it('sposta chiama la funzione con i nomi dei parametri del database', async () => {
    const client = { rpc: vi.fn(async () => ({ data: null, error: null })), from: vi.fn() }
    await creaApiItinerario(client).sposta('id1', 2, 'sera', 0)
    expect(client.rpc).toHaveBeenCalledWith('sposta_tappa', { p_id: 'id1', p_giorno: 2, p_momento: 'sera', p_ordine: 0 })
  })
})

describe('cambioOrologio', () => {
  it('in agosto: da New York a Cancún indietro di 1 ora, da Cancún allo Yucatán indietro di 1 ora', async () => {
    const { cambioOrologio } = await import('./itinerario')
    const agosto = new Date('2027-08-19T12:00:00Z')
    expect(cambioOrologio('America/New_York', 'America/Cancun', agosto)).toBe("Orologi indietro di un'ora")
    expect(cambioOrologio('America/Cancun', 'America/Merida', agosto)).toBe("Orologi indietro di un'ora")
    expect(cambioOrologio('America/Merida', 'America/Cancun', agosto)).toBe("Orologi avanti di un'ora")
    expect(cambioOrologio('America/Cancun', 'America/Cancun', agosto)).toBeNull()
  })
})

describe('tempoFa', () => {
  it('dice quanto tempo fa in italiano', async () => {
    const { tempoFa } = await import('./itinerario')
    const ora = new Date('2027-01-10T12:00:00Z')
    expect(tempoFa('2027-01-10T11:59:40Z', ora)).toBe('adesso')
    expect(tempoFa('2027-01-10T11:57:00Z', ora)).toBe('3 min fa')
    expect(tempoFa('2027-01-10T10:00:00Z', ora)).toBe('2 ore fa')
    expect(tempoFa('2027-01-10T11:00:00Z', ora)).toBe('1 ora fa')
    expect(tempoFa('2027-01-09T09:00:00Z', ora)).toBe('ieri')
    expect(tempoFa('2027-01-05T09:00:00Z', ora)).toBe('5 giorni fa')
  })
})
