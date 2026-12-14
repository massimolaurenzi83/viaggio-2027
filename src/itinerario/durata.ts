/**
 * Minuti stimati da una durata scritta a mano nelle schede ("2 ore", "1 h 30 – 2 h", "3 – 4 ore", "Mezza giornata").
 * Per un intervallo si usa la media; senza numeri si guardano le parole; altrimenti 2 ore.
 */
export function durataMinuti(testo: string): number {
  const t = testo.toLowerCase()
  if (/giornata intera|tutto il giorno|intera giornata/.test(t)) return 480
  if (/mezza giornata/.test(t)) return 240

  const valori: { n: number; unita?: 'h' | 'min'; extra: number }[] = []
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)?)\s*(ore|ora|h|min)?(?:\s+(\d+)(?:\s*min)?)?/g)) {
    const unita = m[2] ? (m[2] === 'min' ? 'min' : 'h') : undefined
    valori.push({ n: parseFloat(m[1].replace(',', '.')), unita, extra: unita === 'h' && m[3] ? parseInt(m[3], 10) : 0 })
  }
  if (valori.length) {
    // Un numero senza unità prende quella del numero successivo ("3 – 4 ore").
    for (let i = valori.length - 2; i >= 0; i--) valori[i].unita ??= valori[i + 1].unita
    const minuti = valori.map((v) => (v.unita === 'min' ? v.n : v.n * 60 + v.extra))
    return Math.round(minuti.reduce((a, b) => a + b, 0) / minuti.length)
  }

  if (/colazione|pranzo|cena|spuntino/.test(t)) return 75
  if (/serata|sera/.test(t)) return 180
  return 120
}
