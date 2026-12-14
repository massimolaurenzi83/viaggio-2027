import { describe, it, expect } from 'vitest'
import { validaLuogo } from './valida'
import type { Luogo, VoceElenco } from './tipi'

const voce: VoceElenco = { slug: 'chichen-itza', nome: 'Chichén Itzá', paese: 'mx', categoria: 'luogo', sezione: 'D', numero: 30 }

function valido(): Luogo {
  return {
    ...voce,
    zona: 'Chichén Itzá', durata: '3–4 ore', costo: '~35 € a testa', daCancun: '2 h 30',
    descrizione: 'La città maya più famosa.', curiosita: 'Il serpente di luce agli equinozi.',
    daSapere: ['Kukulcán è il serpente piumato.'], consigli: ['Arrivate all\'apertura.'],
    orari: '8:00–17:00', biglietti: { prezzo: '~35 €', link: 'https://example.org' },
    posizione: { lat: 20.6843, lng: -88.5678 }, mappa: 'Chichén Itzá, Yucatán',
    fuso: 'America/Merida', aurora: 'Battete le mani davanti alla piramide: risponde con un cinguettio.',
    etichette: [],
    foto: [{ file: 'foto/chichen-itza/1.webp', autore: 'Mario Rossi', licenza: 'CC BY-SA 4.0', fonte: 'https://commons.wikimedia.org/wiki/File:X.jpg' }],
    video: [{ id: 'dQw4w9WgXcQ', titolo: 'Video' }],
  }
}

describe('validaLuogo', () => {
  it('un luogo completo è valido', () => {
    expect(validaLuogo(valido(), voce)).toEqual([])
  })

  it.each(['aurora', 'descrizione', 'zona', 'durata', 'costo'] as const)('manca %s', (campo) => {
    const l = { ...valido(), [campo]: '' }
    expect(validaLuogo(l, voce)).toHaveLength(1)
  })

  it('servono foto con autore, licenza e fonte', () => {
    expect(validaLuogo({ ...valido(), foto: [] }, voce)).toHaveLength(1)
    for (const campo of ['autore', 'licenza', 'fonte'] as const) {
      const l = valido(); l.foto[0] = { ...l.foto[0], [campo]: '' }
      expect(validaLuogo(l, voce).length).toBeGreaterThan(0)
    }
  })

  it('accetta solo licenze libere', () => {
    for (const ok of ['CC0', 'Public domain', 'CC BY 2.0', 'CC BY-SA 3.0']) {
      const l = valido(); l.foto[0].licenza = ok
      expect(validaLuogo(l, voce)).toEqual([])
    }
    for (const no of ['CC BY-NC 2.0', 'CC BY-ND 4.0', 'Fair use', 'Tutti i diritti riservati']) {
      const l = valido(); l.foto[0].licenza = no
      expect(validaLuogo(l, voce)).toHaveLength(1)
    }
  })

  it('rifiuta posizioni fuori dalle zone del viaggio', () => {
    expect(validaLuogo({ ...valido(), posizione: { lat: -88.5678, lng: 20.6843 } }, voce)).toHaveLength(1)
    const ny: VoceElenco = { slug: 'times-square', nome: 'Times Square', paese: 'ny', categoria: 'luogo' }
    const lny: Luogo = { ...valido(), ...ny, fuso: 'America/New_York', posizione: { lat: 40.758, lng: -73.9855 } }
    expect(validaLuogo(lny, ny)).toEqual([])
    expect(validaLuogo({ ...lny, posizione: { lat: 20.68, lng: -88.56 } }, ny)).toHaveLength(1)
  })

  it('il fuso è obbligatorio per i luoghi e coerente col paese', () => {
    expect(validaLuogo({ ...valido(), fuso: undefined }, voce)).toHaveLength(1)
    expect(validaLuogo({ ...valido(), fuso: 'America/New_York' }, voce)).toHaveLength(1)
    const cibo: VoceElenco = { slug: 'cochinita-pibil', nome: 'Cochinita pibil', paese: 'mx', categoria: 'cibo', sezione: 'G', numero: 50 }
    expect(validaLuogo({ ...valido(), ...cibo, fuso: undefined }, cibo)).toEqual([])
  })

  it('id dei video di 11 caratteri', () => {
    expect(validaLuogo({ ...valido(), video: [{ id: 'corto', titolo: 'x' }] }, voce)).toHaveLength(1)
  })

  it('deve corrispondere alla voce dell\'elenco', () => {
    expect(validaLuogo({ ...valido(), slug: 'altro' }, voce)).toHaveLength(1)
    expect(validaLuogo({ ...valido(), paese: 'ny' }, voce).length).toBeGreaterThan(0)
    expect(validaLuogo({ ...valido(), categoria: 'cibo' }, voce)).toHaveLength(1)
  })

  it('fotoWikipedia rimasta nel file è un errore (foto non ancora scaricate)', () => {
    expect(validaLuogo({ ...valido(), fotoWikipedia: ['Chichen Itza'] }, voce)).toHaveLength(1)
  })
})
