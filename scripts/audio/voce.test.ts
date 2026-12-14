import { describe, expect, it } from 'vitest'
import { hashTesto, daRigenerare, ssml, pezzi } from './voce.mjs'

describe('generazione audioguide', () => {
  it('stesso testo e stessa voce → stesso hash; cambia uno dei due → cambia', () => {
    const a = hashTesto('Ciao.', 'azure:it-IT-IsabellaNeural')
    expect(a).toBe(hashTesto('Ciao.', 'azure:it-IT-IsabellaNeural'))
    expect(a).not.toBe(hashTesto('Ciao!', 'azure:it-IT-IsabellaNeural'))
    expect(a).not.toBe(hashTesto('Ciao.', 'piper:paola'))
  })

  it('rigenera solo ciò che manca o è cambiato', () => {
    const indice = { 'x-classica': { durata: 10, hash: 'h1' } }
    expect(daRigenerare(indice, 'x-classica', 'h1')).toBe(false)
    expect(daRigenerare(indice, 'x-classica', 'h2')).toBe(true)
    expect(daRigenerare(indice, 'x-express', 'h1')).toBe(true)
  })

  it('SSML per Azure: lingua, voce, testo con caratteri speciali protetti', () => {
    const s = ssml('Tom & Jerry <3 «ciao»', 'it-IT-IsabellaNeural')
    expect(s).toContain('xml:lang="it-IT"')
    expect(s).toContain('<voice name="it-IT-IsabellaNeural">')
    expect(s).toContain('Tom &amp; Jerry &lt;3 «ciao»')
  })

  it('divide i testi lunghi in pezzi sotto il limite, senza spezzare le frasi', () => {
    const testo = 'Prima frase qui. Seconda frase qui. Terza frase qui.'
    const p = pezzi(testo, 36)
    expect(p).toEqual(['Prima frase qui. Seconda frase qui.', 'Terza frase qui.'])
    expect(pezzi('Corta.', 100)).toEqual(['Corta.'])
  })
})
