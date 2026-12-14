// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ELENCO } from './elenco'
import { validaLuogo } from './valida'
import { LUOGHI, luogoPerSlug, luoghiDi } from './catalogo'

const cartella = join(__dirname, 'luoghi')
const file = existsSync(cartella) ? readdirSync(cartella).filter((f) => f.endsWith('.json')) : []

describe('catalogo', () => {
  it('ogni file corrisponde a una voce dell\'elenco ed è valido', () => {
    for (const f of file) {
      const slug = f.replace(/\.json$/, '')
      const voce = ELENCO.find((v) => v.slug === slug)
      expect(voce, `${f} non è nell'elenco`).toBeDefined()
      const l = JSON.parse(readFileSync(join(cartella, f), 'utf8'))
      expect(validaLuogo(l, voce), f).toEqual([])
    }
  })

  it('ogni foto citata esiste in public/', () => {
    for (const l of LUOGHI) for (const foto of l.foto) {
      expect(existsSync(join(__dirname, '../../public', foto.file)), foto.file).toBe(true)
    }
  })

  it('LUOGHI segue l\'ordine dell\'elenco e si cerca per slug', () => {
    const ordine = ELENCO.map((v) => v.slug).filter((s) => LUOGHI.some((l) => l.slug === s))
    expect(LUOGHI.map((l) => l.slug)).toEqual(ordine)
    expect(LUOGHI).toHaveLength(file.length)
    expect(luogoPerSlug('non-esiste')).toBeUndefined()
    expect(luoghiDi('ny').every((l) => l.paese === 'ny')).toBe(true)
    expect(luoghiDi('mx', 'cibo').every((l) => l.paese === 'mx' && l.categoria === 'cibo')).toBe(true)
  })
})
