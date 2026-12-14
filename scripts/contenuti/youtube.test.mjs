// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { estraiVideo } from './youtube.mjs'

const html = readFileSync(new URL('./__fixtures__/youtube.html', import.meta.url), 'utf8')

describe('estraiVideo', () => {
  it('legge id, titolo, canale e durata dai risultati, saltando le pubblicità', () => {
    expect(estraiVideo(html, 2)).toEqual([
      { id: 'Gb1DIlOTZkU', titolo: 'Chichén Itzá: la città dei Maya', canale: 'Ulisse Documentari', durata: '12:31' },
      { id: 'soUl3hivgp0', titolo: 'Chichen Itza in 4K', canale: 'Travel Channel', durata: '3:05' },
    ])
  })
  it('durata mancante → stringa vuota; pagina senza dati → elenco vuoto', () => {
    expect(estraiVideo(html, 5)[2].durata).toBe('')
    expect(estraiVideo('<html></html>', 5)).toEqual([])
  })
})
