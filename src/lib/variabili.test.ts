import { describe, it, expect } from 'vitest'
import { verificaVariabili } from './variabili'

describe('verificaVariabili', () => {
  it('in produzione fallisce se manca una variabile di Supabase', () => {
    expect(() => verificaVariabili('production', { VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: '' }))
      .toThrow(/VITE_SUPABASE_ANON_KEY/)
  })
  it('in produzione passa con entrambe le variabili', () => {
    expect(() => verificaVariabili('production', { VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'k' })).not.toThrow()
  })
  it('in sviluppo e nei test non controlla', () => {
    expect(() => verificaVariabili('test', {})).not.toThrow()
  })
})
