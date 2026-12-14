import { ELENCO } from './elenco'
import type { Categoria, Luogo, Paese } from './tipi'

const file = import.meta.glob<Luogo>('./luoghi/*.json', { eager: true, import: 'default' })
const perSlug = new Map(Object.values(file).map((l) => [l.slug, l]))

/** Le schede presenti, nell'ordine ufficiale dell'elenco. */
export const LUOGHI: Luogo[] = ELENCO.flatMap((v) => perSlug.get(v.slug) ?? [])

export function luogoPerSlug(slug: string): Luogo | undefined {
  return perSlug.get(slug)
}

export function luoghiDi(paese: Paese, categoria?: Categoria): Luogo[] {
  return LUOGHI.filter((l) => l.paese === paese && (!categoria || l.categoria === categoria))
}
