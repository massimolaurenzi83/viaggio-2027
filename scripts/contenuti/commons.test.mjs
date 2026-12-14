// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { creditoDaImageinfo, licenzaAmmessa, scegliCandidati } from './commons.mjs'

const pagine = Object.values(JSON.parse(readFileSync(new URL('./__fixtures__/imageinfo.json', import.meta.url))).query.pages)
const pagina = (titolo) => pagine.find((p) => p.title === titolo)

describe('licenzaAmmessa', () => {
  it('accetta solo licenze libere', () => {
    for (const ok of ['CC0', 'Public domain', 'CC BY 2.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0 de']) expect(licenzaAmmessa(ok), ok).toBe(true)
    for (const no of ['CC BY-NC 2.0', 'CC BY-ND 4.0', 'CC BY-NC-SA 3.0', 'Fair use', '']) expect(licenzaAmmessa(no), no).toBe(false)
  })
})

describe('creditoDaImageinfo', () => {
  it('ripulisce l\'autore dall\'HTML e prende licenza e fonte', () => {
    expect(creditoDaImageinfo(pagina('File:Chichen Itza 3.jpg').imageinfo[0])).toEqual({
      autore: 'Daniel Schwen',
      licenza: 'CC BY-SA 4.0',
      fonte: 'https://commons.wikimedia.org/wiki/File:Chichen_Itza_3.jpg',
    })
  })
  it('scarta le licenze non libere', () => {
    expect(creditoDaImageinfo(pagina('File:Kukulcan NC.jpg').imageinfo[0])).toBeNull()
  })
  it('toglie i link dal nome dell\'autore', () => {
    const info = (artista) => ({ descriptionurl: 'x', extmetadata: { Artist: { value: artista }, LicenseShortName: { value: 'CC BY 2.0' } } })
    expect(creditoDaImageinfo(info('Anthony Quintano: https://www.flickr.com/photos/quintanomedia/')).autore).toBe('Anthony Quintano')
    expect(creditoDaImageinfo(info('Mario Rossi (https://example.org)')).autore).toBe('Mario Rossi')
  })
  it('senza autore usa "Autore sconosciuto"', () => {
    expect(creditoDaImageinfo(pagina('File:Grande.jpg').imageinfo[0]).autore).toBe('Autore sconosciuto (vedi fonte)')
  })
})

describe('scegliCandidati', () => {
  it('scarta foto piccole, verticali e con licenza non libera; a parità di qualità vince la più pertinente', () => {
    expect(scegliCandidati(pagine, 3).map((p) => p.title)).toEqual(['File:Chichen Itza 3.jpg', 'File:Grande.jpg'])
  })
  it('le foto premiate (priorità più bassa) vengono prima di quelle più pertinenti', () => {
    const conPremio = pagine.map((p) => (p.title === 'File:Grande.jpg' ? { ...p, priorita: 0 } : { ...p, priorita: 2 }))
    expect(scegliCandidati(conPremio, 3).map((p) => p.title)).toEqual(['File:Grande.jpg', 'File:Chichen Itza 3.jpg'])
  })
  it('restituisce al massimo n foto', () => {
    expect(scegliCandidati(pagine, 1)).toHaveLength(1)
  })
})
