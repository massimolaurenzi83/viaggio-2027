export function hashTesto(testo: string, voce: string): string
export function daRigenerare(indice: Record<string, { durata: number; hash: string }>, chiave: string, hash: string): boolean
export function ssml(testo: string, voce: string): string
export function pezzi(testo: string, max: number): string[]
