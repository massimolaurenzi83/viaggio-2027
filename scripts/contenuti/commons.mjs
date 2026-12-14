// Funzioni pure per scegliere foto e crediti da Wikimedia Commons (testate in commons.test.mjs).

const LIBERA = /^(cc0|public domain|pd\b|cc[ -]by(-sa)?\b)/i
const VIETATA = /\b(nc|nd)\b|fair use/i

/** Solo CC0, pubblico dominio, CC BY e CC BY-SA (niente NC/ND/fair use). */
export function licenzaAmmessa(nome) {
  return typeof nome === 'string' && LIBERA.test(nome.trim()) && !VIETATA.test(nome)
}

function senzaHtml(testo) {
  return String(testo ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** { autore, licenza, fonte } dai metadati Commons, oppure null se la licenza non è libera. */
export function creditoDaImageinfo(info) {
  const meta = info?.extmetadata ?? {}
  const licenza = senzaHtml(meta.LicenseShortName?.value)
  if (!licenzaAmmessa(licenza)) return null
  const autore = senzaHtml(meta.Artist?.value)
    .replace(/\(?\s*https?:\/\/\S+\s*\)?/g, '')
    .replace(/[\s:;,-]+$/, '')
    .trim() || 'Autore sconosciuto (vedi fonte)'
  return { autore: autore.slice(0, 120), licenza, fonte: info.descriptionurl }
}

/**
 * Foto adatte (lato lungo ≥ 1200 px, non troppo verticali, licenza libera).
 * Ordine: prima le premiate (`priorita` 0 = Featured, 1 = Quality, 2 = ricerca normale), poi le più pertinenti (`index` della ricerca).
 */
export function scegliCandidati(pagine, n) {
  return pagine
    .filter((p) => {
      const i = p.imageinfo?.[0]
      if (!i || Math.max(i.width, i.height) < 1200) return false
      if (i.height / i.width > 1.3) return false
      return creditoDaImageinfo(i) !== null
    })
    .sort((a, b) => (a.priorita ?? 9) - (b.priorita ?? 9) || (a.index ?? 999) - (b.index ?? 999))
    .slice(0, n)
}
