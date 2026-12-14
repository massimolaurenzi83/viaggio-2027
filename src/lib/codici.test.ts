import { describe, it, expect } from 'vitest'
import * as ts from './codici'
// @ts-expect-error modulo ESM puro senza tipi, usato dallo script dei link
import * as mjs from '../../scripts/lib/codici.mjs'

for (const [versione, m] of [['src/lib/codici.ts', ts], ['scripts/lib/codici.mjs', mjs]] as const) {
  describe(`codici d'invito (${versione})`, () => {
    it('normalizzaCodice toglie spazi e trattini e mette in maiuscolo', () => {
      expect(m.normalizzaCodice(' k7m2-qx9p ')).toBe('K7M2QX9P')
    })
    it('estraiCodice accetta un link intero', () => {
      expect(m.estraiCodice('https://x.github.io/viaggio-2027/#/invito/K7M2QX9P')).toBe('K7M2QX9P')
    })
    it('estraiCodice accetta un codice digitato con spazi e minuscole', () => {
      expect(m.estraiCodice('k7m2 qx9p')).toBe('K7M2QX9P')
    })
    it('estraiCodice rifiuta 7 caratteri', () => {
      expect(m.estraiCodice('K7M2QX9')).toBeNull()
    })
    it("estraiCodice rifiuta caratteri fuori dall'alfabeto", () => {
      expect(m.estraiCodice('K7M2QX0P')).toBeNull()
    })
    it('formattaCodice aggiunge il trattino', () => {
      expect(m.formattaCodice('K7M2QX9P')).toBe('K7M2-QX9P')
    })
    it('linkInvito costruisce il link con il codice', () => {
      expect(m.linkInvito('https://x.github.io/viaggio-2027/', 'K7M2QX9P')).toBe('https://x.github.io/viaggio-2027/#/invito/K7M2QX9P')
    })
    it('generaCodice usa i byte casuali come indici', () => {
      expect(m.generaCodice(() => new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]))).toBe('ABCDEFGH')
      expect(m.generaCodice(() => new Uint8Array([32, 63, 255, 8, 0, 0, 0, 0]))).toBe('A99JAAAA')
    })
    it("generaCodice produce 8 caratteri dell'alfabeto", () => {
      expect(m.generaCodice()).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{8}$/)
    })
  })
}
