import { describe, expect, it } from 'vitest'
import { testoDaDire, voceParola } from './parole-voce.mjs'

describe('pronuncia delle parole', () => {
  it('inglese e spagnolo: si legge la parola, con la voce madrelingua', () => {
    expect(testoDaDire({ lingua: 'en', parola: 'Fuhgeddaboudit', pronuncia: 'fa-ghè-da-ba-u-dit' })).toBe('Fuhgeddaboudit')
    expect(testoDaDire({ lingua: 'es', parola: '¿Qué onda?', pronuncia: 'ke ònda' })).toBe('¿Qué onda?')
    expect(voceParola('en')).toBe('en_US-lessac-medium')
    expect(voceParola('es')).toBe('es_MX-claude-high')
  })

  it('maya: la voce spagnola legge la pronuncia scritta, senza note tra parentesi, trattini e accenti italiani', () => {
    expect(testoDaDire({ lingua: 'yua', parola: "Ma'alob", pronuncia: 'ma-a-lòb (con una piccola pausa tra le due a)' })).toBe('maalób')
    expect(voceParola('yua')).toBe('es_MX-claude-high')
  })
})
